import type { LessonProgress } from "./types";

export type StampLevel = 0 | 1 | 2 | 3;

/** Lessons that end in a practice test only. They never earn a stamp. */
export const PRACTICE_ONLY = new Set(["EDU02", "ENV01", "HIS01", "SCI03", "SOC01"]);

export const STAMPS = [
  null,
  { level: 1, key: "novice", name: "First Light", tier: "Novice", range: "70–79%", color: "#3f6b4d", line: "The spark is lit." },
  { level: 2, key: "competent", name: "Steady Course", tier: "Competent", range: "80–89%", color: "#2f4b8a", line: "You know the way." },
  { level: 3, key: "expert", name: "Mind Mastered", tier: "Expert", range: "90% and up", color: "#b8301a", line: "You could teach this." },
] as const;

/** `percentage` is already floored by the store, so 69.9 never reaches level 1. */
export function stampLevel(percentage: number | null | undefined): StampLevel {
  if (percentage == null || percentage < 70) return 0;
  if (percentage < 80) return 1;
  return percentage < 90 ? 2 : 3;
}

export function lessonStamp(passageCode: string, progress?: LessonProgress): StampLevel {
  return PRACTICE_ONLY.has(passageCode) ? 0 : stampLevel(progress?.quiz_score);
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
