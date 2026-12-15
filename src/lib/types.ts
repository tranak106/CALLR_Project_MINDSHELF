/** Shared domain types. Mirrors the Postgres schema in supabase/migrations. */

export const CEFR_LEVELS = ["A1", "A2", "B1", "B2", "C1", "C2"] as const;
export type CefrLevel = (typeof CEFR_LEVELS)[number];

export function isCefrLevel(v: unknown): v is CefrLevel {
  return typeof v === "string" && (CEFR_LEVELS as readonly string[]).includes(v);
}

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
  slug: string;
  title: string;
  author: string;
  level_cefr: CefrLevel;
  word_count: number;
  cover_style_json: unknown;
}

export interface Passage extends PassageSummary {
  body_markdown: string;
  source_note: string;
  licence_note: string;
}

export interface VocabItem {
  id: string;
  passage_id: string;
  headword: string;
  part_of_speech: string;
  definition_en: string;
  example_en: string;
}

export interface Question {
  id: string;
  passage_id: string;
  prompt: string;
  options_json: string[];
  correct_index: number;
  explanation: string;
  sort_order: number;
}
