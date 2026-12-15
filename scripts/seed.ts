/**
 * Seed / sync content from `content/sheet-lessons.json` into Supabase.
 *
 *   npm run sync:sheet       # export from Google Sheet -> content/sheet-lessons.json
 *   npm run seed             # validate + upsert into Supabase
 *   npm run seed -- --check  # validate only, no database writes
 *
 * Idempotent: themes and passages are upserted by slug; vocab items are
 * upserted by (passage_id, headword) so learners' saved words survive re-seeding;
 * questions are replaced per passage.
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { config } from "dotenv";
import { createClient } from "@supabase/supabase-js";
import { parseCoverStyle, type CoverStyle, type QuestionKind, type Scene } from "../src/lib/types";
import { contrastRatio } from "../src/lib/contrast";

config({ path: ".env.local", quiet: true });
config({ quiet: true });

const DATA_PATH = path.resolve(__dirname, "..", "content", "sheet-lessons.json");
const CHECK_ONLY = process.argv.includes("--check");

interface SheetPayload {
  sheet_id: string;
  themes: { slug: string; title: string; description: string; sort_order: number }[];
  lessons: {
    passage_code: string;
    slug: string;
    theme_slug: string;
    title: string;
    short_title: string;
    author: string;
    word_count: number;
    body_markdown: string;
    scenes: Scene[];
    cover_style: CoverStyle;
    media_url: string;
    media_caption: string;
    source_note: string;
    licence_note: string;
    published: boolean;
    vocab: {
      concept_id: string;
      headword: string;
      part_of_speech: string;
      definition_en: string;
      definition_vi: string;
      diagram_ref: string;
      example_en: string;
    }[];
    questions: {
      kind: QuestionKind;
      after_scene: number | null;
      prompt: string;
      options: string[];
      correct_index: number;
      explanation: string;
    }[];
  }[];
}

function fail(msg: string): never {
  console.error(`✗ ${msg}`);
  process.exit(1);
}

function validate(payload: SheetPayload) {
  const themeSlugs = new Set(payload.themes.map((t) => t.slug));
  for (const l of payload.lessons) {
    if (!themeSlugs.has(l.theme_slug)) fail(`${l.passage_code}: unknown theme "${l.theme_slug}"`);
    if (!l.scenes.length) fail(`${l.passage_code}: has no scenes`);
    if (!l.licence_note.trim()) fail(`${l.passage_code}: missing licence_note`);

    const cover = parseCoverStyle(l.cover_style);
    const ratio = contrastRatio(cover.color, cover.ink);
    if (ratio < 4.5) fail(`${l.passage_code}: spine contrast ${ratio.toFixed(2)}:1 is below 4.5:1`);

    if (l.questions.length < 3 || l.questions.length > 5) {
      fail(`${l.passage_code}: expected 3–5 questions, got ${l.questions.length}`);
    }
    l.questions.forEach((q, i) => {
      if (!q.prompt || q.options.length < 2) fail(`${l.passage_code}: question ${i + 1} incomplete`);
      if (q.correct_index < 0 || q.correct_index >= q.options.length) {
        fail(`${l.passage_code}: question ${i + 1} correct_index out of range`);
      }
    });
  }
}

async function main() {
  const payload = JSON.parse(readFileSync(DATA_PATH, "utf8")) as SheetPayload;
  validate(payload);
  console.log(`✓ Validated ${payload.themes.length} themes and ${payload.lessons.length} lessons from sheet snapshot`);
  if (CHECK_ONLY) return;

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) fail("Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SECRET_KEY (see .env.example)");
  const db = createClient(url, key, { auth: { persistSession: false } });

  // Upsert themes and remove old placeholder themes not in the sheet
  const { data: themeRows, error: tErr } = await db
    .from("themes")
    .upsert(payload.themes, { onConflict: "slug" })
    .select("id, slug");
  if (tErr) fail(`themes: ${tErr.message}`);
  const themeId = new Map(themeRows!.map((t) => [t.slug as string, t.id as string]));

  const validLessonSlugs: string[] = [];
  for (const l of payload.lessons) {
    validLessonSlugs.push(l.slug);
    const { data: row, error } = await db
      .from("passages")
      .upsert(
        {
          passage_code: l.passage_code,
          slug: l.slug,
          theme_id: themeId.get(l.theme_slug),
          title: l.title,
          author: l.author,
          level_cefr: null,
          word_count: l.word_count,
          body_markdown: l.body_markdown,
          scenes_json: l.scenes,
          cover_style_json: parseCoverStyle(l.cover_style),
          media_url: l.media_url,
          media_caption: l.media_caption,
          source_note: l.source_note,
          licence_note: l.licence_note,
          published: l.published,
        },
        { onConflict: "slug" },
      )
      .select("id")
      .single();
    if (error) fail(`passage ${l.passage_code}: ${error.message}`);
    const passageId = row!.id as string;

    // Vocab / concepts: upsert so learners' saved words survive re-seeding
    if (l.vocab.length) {
      const { error: vErr } = await db.from("vocab_items").upsert(
        l.vocab.map((v) => ({
          passage_id: passageId,
          concept_id: v.concept_id,
          headword: v.headword,
          part_of_speech: v.part_of_speech,
          definition_en: v.definition_en,
          definition_vi: v.definition_vi,
          diagram_ref: v.diagram_ref,
          example_en: v.example_en,
        })),
        { onConflict: "passage_id,headword" },
      );
      if (vErr) fail(`vocab for ${l.passage_code}: ${vErr.message}`);
    }
    const keepHeadwords = l.vocab.map((v) => v.headword);
    let delVocab = db.from("vocab_items").delete().eq("passage_id", passageId);
    if (keepHeadwords.length) {
      delVocab = delVocab.not(
        "headword",
        "in",
        `(${keepHeadwords.map((h) => `"${h.replace(/"/g, '\\"')}"`).join(",")})`,
      );
    }
    const { error: dvErr } = await delVocab;
    if (dvErr) fail(`vocab cleanup for ${l.passage_code}: ${dvErr.message}`);

    // Questions: replace per passage
    const { error: qdErr } = await db.from("questions").delete().eq("passage_id", passageId);
    if (qdErr) fail(`questions cleanup for ${l.passage_code}: ${qdErr.message}`);
    const { error: qErr } = await db.from("questions").insert(
      l.questions.map((q, i) => ({
        passage_id: passageId,
        kind: q.kind,
        after_scene: q.after_scene,
        prompt: q.prompt,
        options_json: q.options,
        correct_index: q.correct_index,
        explanation: q.explanation,
        sort_order: i,
      })),
    );
    if (qErr) fail(`questions for ${l.passage_code}: ${qErr.message}`);
  }

  // Clean up any stale placeholder passages/themes no longer in the sheet
  const { error: stalePassagesErr } = await db
    .from("passages")
    .delete()
    .not("slug", "in", `(${validLessonSlugs.map((s) => `"${s}"`).join(",")})`);
  if (stalePassagesErr) fail(`stale passages cleanup: ${stalePassagesErr.message}`);

  const validThemeSlugs = payload.themes.map((t) => t.slug);
  const { error: staleThemesErr } = await db
    .from("themes")
    .delete()
    .not("slug", "in", `(${validThemeSlugs.map((s) => `"${s}"`).join(",")})`);
  if (staleThemesErr) fail(`stale themes cleanup: ${staleThemesErr.message}`);

  console.log(`✓ Seeded ${payload.themes.length} themes and ${payload.lessons.length} lessons into Supabase`);
}

main().catch((e) => fail(e instanceof Error ? e.message : String(e)));
