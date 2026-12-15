/** Shared domain types. Mirrors the Postgres schema in supabase/migrations. */

export type ProgressStatus = "unread" | "reading" | "done";

/** Visual description of a book spine; stored in passages.cover_style_json. */
export interface CoverStyle {
  /** Spine background colour (hex). */
  color: string;
  /** Title colour (hex); must reach 4.5:1 against `color`. */
  ink: string;
  font: "serif" | "sans" | "mono";
  ornament: "none" | "bands" | "rule" | "dot";
  /** Optional overrides; otherwise derived deterministically from the slug. */
  heightPct?: number;
  widthPx?: number;
}

export const DEFAULT_COVER: CoverStyle = {
  color: "#6e4a2c",
  ink: "#f6ecdc",
  font: "serif",
  ornament: "none",
};

export function parseCoverStyle(raw: unknown): CoverStyle {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const hex = (v: unknown, d: string) => (typeof v === "string" && /^#[0-9a-f]{6}$/i.test(v) ? v : d);
  const pick = <T extends string>(v: unknown, opts: readonly T[], d: T): T =>
    typeof v === "string" && (opts as readonly string[]).includes(v) ? (v as T) : d;
  return {
    color: hex(r.color, DEFAULT_COVER.color),
    ink: hex(r.ink, DEFAULT_COVER.ink),
    font: pick(r.font, ["serif", "sans", "mono"] as const, DEFAULT_COVER.font),
    ornament: pick(r.ornament, ["none", "bands", "rule", "dot"] as const, DEFAULT_COVER.ornament),
    heightPct: typeof r.heightPct === "number" ? r.heightPct : undefined,
    widthPx: typeof r.widthPx === "number" ? r.widthPx : undefined,
  };
}

export interface Scene {
  index: number;
  title: string;
  text: string;
  diagram_ref: string;
}

export interface Theme {
  id: string;
  slug: string;
  title: string;
  description: string;
  sort_order: number;
}

export interface PassageSummary {
  id: string;
  theme_id: string;
  passage_code: string | null;
  slug: string;
  title: string;
  author: string;
  word_count: number;
  scenes_json: Scene[];
  cover_style_json: unknown;
}

export interface Passage extends PassageSummary {
  body_markdown: string;
  media_url: string;
  media_caption: string;
  audio_url: string | null;
  source_note: string;
  licence_note: string;
}

export interface VocabItem {
  id: string;
  passage_id: string;
  concept_id: string | null;
  headword: string;
  part_of_speech: string;
  definition_en: string;
  definition_vi: string;
  diagram_ref: string;
  example_en: string;
}

export type QuestionKind = "checkpoint" | "hook" | "quiz";

export interface Question {
  id: string;
  passage_id: string;
  kind: QuestionKind;
  after_scene: number | null;
  prompt: string;
  options_json: string[];
  correct_index: number;
  explanation: string;
  sort_order: number;
}
