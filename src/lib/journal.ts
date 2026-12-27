import type { LessonProgress } from "./types";

export type StampLevel = 0 | 1 | 2 | 3;

export type EarnedLevel = Exclude<StampLevel, 0>;

/** The three levels are the same in every theme; only the picture and title change. */
export const LEVELS = {
  1: { key: "novice", tier: "Novice", range: "70–79%" },
  2: { key: "competent", tier: "Competent", range: "80–89%" },
  3: { key: "expert", tier: "Expert", range: "90% and up" },
} as const;

interface StampSet {
  color: string;
  /** Mastery titles for levels 1, 2 and 3. */
  titles: readonly [string, string, string];
}

/** One set per theme slug. Pictures: `public/journal/stamps/<theme>/<level key>.svg`. */
export const STAMP_SETS: Record<string, StampSet> = {
  education: { color: "#2f4b8a", titles: ["Page Turner", "Bright Mind", "Wise Owl"] },
  environment: { color: "#3f6b4d", titles: ["Seed Planter", "Forest Keeper", "Earth Guardian"] },
  history: { color: "#8a4b1f", titles: ["Relic Finder", "Trail Reader", "Time Keeper"] },
  maths: { color: "#5b3f8c", titles: ["Number Spotter", "Pattern Finder", "Code Breaker"] },
  science: { color: "#b8301a", titles: ["Spark Catcher", "Lab Explorer", "Atom Master"] },
  society: { color: "#1f6570", titles: ["Young Trader", "Bridge Builder", "World Shaper"] },
};

/** Used for a theme that has no set of its own yet. */
const DEFAULT_SET: StampSet = { color: "#1d1b19", titles: ["First Light", "Steady Course", "Mind Mastered"] };

export interface Stamp {
  name: string;
  tier: string;
  color: string;
  src: string;
}

export function themeStamp(themeSlug: string, level: EarnedLevel): Stamp;
export function themeStamp(themeSlug: string, level: StampLevel): Stamp | null;
export function themeStamp(themeSlug: string, level: StampLevel): Stamp | null {
  if (level === 0) return null;
  const own = Object.hasOwn(STAMP_SETS, themeSlug);
  const set = own ? STAMP_SETS[themeSlug] : DEFAULT_SET;
  const { key, tier } = LEVELS[level];
  return {
    name: set.titles[level - 1],
    tier,
    color: set.color,
    src: `/journal/stamps/${own ? `${themeSlug}/` : ""}${key}.svg`,
  };
}

/** `percentage` is already floored by the store, so 69.9 never reaches level 1. */
export function stampLevel(percentage: number | null | undefined): StampLevel {
  if (percentage == null || percentage < 70) return 0;
  if (percentage < 80) return 1;
  return percentage < 90 ? 2 : 3;
}

export function lessonStamp(progress?: LessonProgress): StampLevel {
  return stampLevel(progress?.quiz_score);
}

/** [one thing learned, something still hard, a sentence with a new word] */
export type Reflection = [string, string, string];

const storageKey = (learner: string) => `ms-reflections-v1:${learner.toLowerCase()}`;

function readAll(learner: string): Record<string, Reflection> {
  try {
    return JSON.parse(window.localStorage.getItem(storageKey(learner)) ?? "{}") as Record<string, Reflection>;
  } catch {
    return {};
  }
}

export function readReflection(learner: string, passageCode: string): Reflection {
  return readAll(learner)[passageCode] ?? ["", "", ""];
}

export function saveReflection(learner: string, passageCode: string, value: Reflection): void {
  try {
    window.localStorage.setItem(storageKey(learner), JSON.stringify({ ...readAll(learner), [passageCode]: value }));
  } catch {
    // Private browsing or full storage: the text stays on screen.
  }
}

/** Write-only copy to the sheet. It is never read back, because sign-in is by username alone. */
export async function sendReflection(learnerId: string, passageCode: string, [learned, stillHard, sentence]: Reflection): Promise<void> {
  try {
    await fetch("/api/sheet", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "saveReflection", learnerId, passageCode, learned, stillHard, sentence }),
    });
  } catch {
    // Offline: the local copy remains.
  }
}
