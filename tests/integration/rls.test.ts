/**
 * RLS integration test. Requires the local Supabase stack to be running and
 * seeded (`npm run db:start && npm run seed`). Skipped when env is missing.
 */
import { config } from "dotenv";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

config({ path: ".env.local", quiet: true });

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const secretKey = process.env.SUPABASE_SECRET_KEY;
const enabled = Boolean(url && anonKey && secretKey);

const opts = { auth: { persistSession: false, autoRefreshToken: false } };

describe.skipIf(!enabled)("row-level security", () => {
  let admin: SupabaseClient;
  let anon: SupabaseClient;
  const users: { id: string; client: SupabaseClient }[] = [];
  let passageId: string;
  let vocabId: string;
  let draftId: string;

  async function makeUser(tag: string) {
    const email = `rls-${tag}-${Date.now()}@example.test`;
    const password = "correct-horse-battery";
    const { data, error } = await admin.auth.admin.createUser({ email, password, email_confirm: true });
    if (error) throw error;
    const client = createClient(url!, anonKey!, opts);
    const { error: sErr } = await client.auth.signInWithPassword({ email, password });
    if (sErr) throw sErr;
    users.push({ id: data.user.id, client });
    return { id: data.user.id, client };
  }

  beforeAll(async () => {
    admin = createClient(url!, secretKey!, opts);
    anon = createClient(url!, anonKey!, opts);
    const { data: p } = await admin.from("passages").select("id, theme_id").eq("published", true).limit(1).single();
    passageId = p!.id;
    const { data: v } = await admin.from("vocab_items").select("id").eq("passage_id", passageId).limit(1).single();
    vocabId = v!.id;
    const { data: d, error } = await admin
      .from("passages")
      .insert({
        theme_id: p!.theme_id,
        slug: `rls-draft-${Date.now()}`,
        title: "Draft",
        author: "test",
        level_cefr: "A1",
        word_count: 1,
        body_markdown: "draft",
        licence_note: "test",
        published: false,
      })
      .select("id")
      .single();
    if (error) throw error;
    draftId = d!.id;
  });

  afterAll(async () => {
    if (draftId) await admin.from("passages").delete().eq("id", draftId);
    for (const u of users) await admin.auth.admin.deleteUser(u.id);
  });

  it("lets anonymous visitors read themes and published passages", async () => {
    const { data: themes } = await anon.from("themes").select("slug");
    expect(themes!.length).toBeGreaterThanOrEqual(3);
    const { data: passages } = await anon.from("passages").select("id");
    expect(passages!.length).toBeGreaterThanOrEqual(9);
  });

  it("hides unpublished passages", async () => {
    const { data } = await anon.from("passages").select("id").eq("id", draftId);
    expect(data).toEqual([]);
  });

  it("blocks content writes from anon and signed-in users", async () => {
    const { error } = await anon.from("themes").insert({ slug: "hack", title: "x" });
    expect(error).not.toBeNull();
    const a = await makeUser("writer");
    const { data } = await a.client.from("passages").update({ title: "pwned" }).eq("id", passageId).select();
    expect(data ?? []).toEqual([]);
  });

  it("creates a profile on sign-up, visible only to its owner", async () => {
    const a = await makeUser("a");
    const b = await makeUser("b");
    const { data: own } = await a.client.from("profiles").select("id").eq("id", a.id);
    expect(own).toHaveLength(1);
    const { data: other } = await b.client.from("profiles").select("id").eq("id", a.id);
    expect(other).toEqual([]);
  });

  it("keeps progress and saved words private to each user", async () => {
    const a = await makeUser("p1");
    const b = await makeUser("p2");
    const ins = await a.client.from("progress").insert({ user_id: a.id, passage_id: passageId, status: "reading" });
    expect(ins.error).toBeNull();
    const sw = await a.client.from("saved_words").insert({ user_id: a.id, vocab_item_id: vocabId });
    expect(sw.error).toBeNull();

    expect((await b.client.from("progress").select("*").eq("user_id", a.id)).data).toEqual([]);
    expect((await b.client.from("saved_words").select("*").eq("user_id", a.id)).data).toEqual([]);
    expect((await anon.from("progress").select("*")).data).toEqual([]);

    // B cannot write rows on A's behalf.
    const forged = await b.client.from("progress").insert({ user_id: a.id, passage_id: passageId });
    expect(forged.error).not.toBeNull();
  });
});
