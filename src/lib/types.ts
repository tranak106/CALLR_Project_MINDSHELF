/** Shared domain types for MindShelf (Google Sheets + Apps Script backend). */

export type ProgressStatus = "unread" | "reading" | "done";

/** Visual description of a book spine on the 2D bookshelf. */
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
  slug: string;
  title: string;
  description: string;
  sort_order: number;
}

export interface VocabItem {
  concept_id: string;
  headword: string;
  part_of_speech: string;
  definition_en: string;
  definition_vi: string;
  diagram_ref: string;
  example_en: string;
}

export type MedalTier = "gold" | "silver" | "bronze" | null;

export type QuestionKind = "checkpoint" | "hook" | "quiz" | "practice";
export type QuestionType = "mcq" | "true_false" | "gap_fill" | "ordering" | "comprehension";

export interface ComprehensionGrade {
  answer: string;
  factualAccuracy: boolean;
  understandingScore: number;
  wordingScore: number;
  totalPoints: number;
  feedback: string;
  gradedBy: "gemini" | "fallback";
}

export interface Question {
  id: string;
  kind: QuestionKind;
  category?: string;
  type: QuestionType;
  after_scene: number | null;
  prompt: string;
  /** For MCQ / True-False: answer choices. For ordering: the blocks to arrange. */
  options: string[];
  /** For MCQ / True-False: 0-based index of the correct option. */
  correct_index: number | null;
  /** For Gap-fill: target word or phrase. */
  correct_answer?: string;
  /** For ordering: the target sequence of blocks (case-insensitive match). */
  correct_order?: string[];
  /** For Comprehension: 6-point grading rubric from the Practise tab's Answer column. */
  rubric?: string;
  /** Point weight (1 for objective tasks, 6 for full-sentence Comprehension). */
  points?: number;
  explanation: string;
}

export interface Lesson {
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
  audio_url?: string | null;
  source_note: string;
  licence_note: string;
  published: boolean;
  vocab: VocabItem[];
  questions: Question[];
  practice_questions?: Question[];
}

export interface Catalog {
  sheet_id: string;
  themes: Theme[];
  lessons: Lesson[];
}

export interface LearnerProfile {
  username: string;
}

export interface LessonProgress {
  passage_code: string;
  status: ProgressStatus;
  quiz_score: number | null;
  medal?: MedalTier;
  stamp?: boolean;
  stamp_date?: string;
  /** When the stamp level last went up. */
  mastered_at?: string;
  attempts?: number;
  checkpoints_completed?: boolean;
  missed_question_ids?: string[];
  updated_at: string;
}

export interface SavedWord {
  concept_id: string;
  passage_code: string;
  headword: string;
  part_of_speech: string;
  definition_en: string;
  definition_vi: string;
  example_en: string;
  box: 1 | 2 | 3 | 4 | 5;
  next_review_at: string;
}
