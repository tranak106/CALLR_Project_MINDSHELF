/**
 * Seed / sync content from ./content into Supabase.
 *
 *   npm run seed            # validate + upsert
 *   npm run seed -- --check # validate only, no database writes
 *
 * Idempotent: themes and passages are upserted by slug; vocab items are
 * upserted by (passage, headword) so learners' saved words survive re-seeding;
 * questions are replaced per passage.
 */
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { config } from "dotenv";
import matter from "gray-matter";
import { createClient } from "@supabase/supabase-js";
import { isCefrLevel, parseCoverStyle, type CefrLevel, type CoverStyle } from "../src/lib/types";
import { countWords, inflections, tokenize } from "../src/lib/vocab-match";
import { contrastRatio } from "../src/lib/contrast";

config({ path: ".env.local", quiet: true });
config({ quiet: true });

const ROOT = path.resolve(__dirname, "..", "content");
const CHECK_ONLY = process.argv.includes("--check");

interface ThemeFile {
  slug: string;
  title: string;
  description: string;
  sort_order: number;
}

interface PassageFile {
  slug: string;
  theme: string;
  title: string;
  author: string;
  level: CefrLevel;
  published: boolean;
  source_note: string;
  licence_note: string;
  cover: CoverStyle;
  body: string;
  word_count: number;
  vocab: { headword: string; part_of_speech: string; definition_en: string; example_en: string }[];
  questions: { prompt: string; options: string[]; correct: number; explanation: string }[];
}

function fail(msg: string): never {
  console.error(`✗ ${msg}`);
  process.exit(1);
}

function loadThemes(): ThemeFile[] {
  return JSON.parse(readFileSync(path.join(ROOT, "themes.json"), "utf8"));
}

export function loadPassages(themeSlugs: Set<string>): PassageFile[] {
  const dir = path.join(ROOT, "passages");
  const files = readdirSync(dir).filter((f) => f.endsWith(".md")).sort();
  return files.map((file) => {
    const slug = file.replace(/\.md$/, "");
    const { data, content } = matter(readFileSync(path.join(dir, file), "utf8"));
    const where = `content/passages/${file}`;
    const req = (k: string) => {
      if (typeof data[k] !== "string" || !data[k].trim()) fail(`${where}: missing "${k}"`);
      return data[k] as string;
    };

    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) fail(`${where}: filename must be a kebab-case slug`);
    const theme = req("theme");
    if (!themeSlugs.has(theme)) fail(`${where}: unknown theme "${theme}"`);
    if (!isCefrLevel(data.level)) fail(`${where}: level must be one of A1–C2`);
    const licence_note = req("licence_note");

    const cover = parseCoverStyle(data.cover);
    const ratio = contrastRatio(cover.color, cover.ink);
    if (ratio < 4.5) fail(`${where}: cover ink/colour contrast ${ratio.toFixed(2)}:1 is below 4.5:1`);

    const vocab = (data.vocab ?? []) as PassageFile["vocab"];
    const questions = (data.questions ?? []) as PassageFile["questions"];
    if (questions.length < 3 || questions.length > 5) fail(`${where}: needs 3–5 questions (has ${questions.length})`);
    questions.forEach((q, i) => {
      if (!q.prompt || !Array.isArray(q.options) || q.options.length < 2)
        fail(`${where}: question ${i + 1} needs a prompt and at least 2 options`);
      if (!Number.isInteger(q.correct) || q.correct < 0 || q.correct >= q.options.length)
        fail(`${where}: question ${i + 1} has an out-of-range "correct" index`);
    });

    const bodyWords = new Set(
      tokenize(content)
        .filter((t) => t.isWord)
        .map((t) => t.text.toLowerCase()),
    );
    for (const v of vocab) {
      if (!v.headword || !v.part_of_speech || !v.definition_en) fail(`${where}: incomplete vocab item "${v.headword}"`);
      if (/\s/.test(v.headword)) fail(`${where}: headword "${v.headword}" must be a single word`);
      if (!inflections(v.headword).some((f) => bodyWords.has(f)))
        fail(`${where}: headword "${v.headword}" does not appear in the passage body`);
    }

    return {
      slug,
      theme,
      title: req("title"),
      author: req("author"),
      level: data.level,
      published: data.published !== false,
      source_note: typeof data.source_note === "string" ? data.source_note : "",
      licence_note,
      cover,
      body: content.trim() + "\n",
      word_count: countWords(content),
      vocab,
      questions,
    };
  });
}

async function main() {
  const themes = loadThemes();
  const passages = loadPassages(new Set(themes.map((t) => t.slug)));
  console.log(`✓ Validated ${themes.length} themes and ${passages.length} passages`);
  for (const p of passages) console.log(`  ${p.level}  ${String(p.word_count).padStart(4)} words  ${p.slug}`);
  if (CHECK_ONLY) return;

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) fail("Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SECRET_KEY (see .env.example)");
  const db = createClient(url, key, { auth: { persistSession: false } });

  const { data: themeRows, error: tErr } = await db
    .from("themes")
    .upsert(themes, { onConflict: "slug" })
    .select("id, slug");
  if (tErr) fail(`themes: ${tErr.message}`);
  const themeId = new Map(themeRows!.map((t) => [t.slug, t.id as string]));

  for (const p of passages) {
    const { data: row, error } = await db
      .from("passages")
      .upsert(
        {
          slug: p.slug,
          theme_id: themeId.get(p.theme),
          title: p.title,
          author: p.author,
          level_cefr: p.level,
          word_count: p.word_count,
          body_markdown: p.body,
          cover_style_json: p.cover,
          source_note: p.source_note,
          licence_note: p.licence_note,
          published: p.published,
        },
        { onConflict: "slug" },
      )
      .select("id")
      .single();
    if (error) fail(`passage ${p.slug}: ${error.message}`);
    const passageId = row!.id as string;

    // Vocab: upsert, then remove headwords no longer in the file.
    if (p.vocab.length) {
      const { error: vErr } = await db
        .from("vocab_items")
        .upsert(
          p.vocab.map((v) => ({ ...v, passage_id: passageId })),
          { onConflict: "passage_id,headword" },
        );
      if (vErr) fail(`vocab for ${p.slug}: ${vErr.message}`);
    }
    const keep = p.vocab.map((v) => v.headword);
    let del = db.from("vocab_items").delete().eq("passage_id", passageId);
    if (keep.length) del = del.not("headword", "in", `(${keep.map((h) => `"${h.replace(/"/g, '\\"')}"`).join(",")})`);
    const { error: dErr } = await del;
    if (dErr) fail(`vocab cleanup for ${p.slug}: ${dErr.message}`);

    // Questions: replace.
    const { error: qdErr } = await db.from("questions").delete().eq("passage_id", passageId);
    if (qdErr) fail(`questions cleanup for ${p.slug}: ${qdErr.message}`);
    const { error: qErr } = await db.from("questions").insert(
      p.questions.map((q, i) => ({
        passage_id: passageId,
        prompt: q.prompt,
        options_json: q.options,
        correct_index: q.correct,
        explanation: q.explanation ?? "",
        sort_order: i,
      })),
    );
    if (qErr) fail(`questions for ${p.slug}: ${qErr.message}`);
  }
  console.log("✓ Seeded database");
}

main().catch((e) => fail(e instanceof Error ? e.message : String(e)));
