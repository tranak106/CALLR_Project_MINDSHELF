"use client";

import type { LearnerProfile, LessonProgress, ProgressStatus, SavedWord } from "./types";

const STORAGE_KEY = "rr-learner-state-v1";
const EVENT_NAME = "rr-learner-state-change";

export interface LearnerState {
  profile: LearnerProfile | null;
  progress: Record<string, LessonProgress>;
  savedWords: Record<string, SavedWord>;
}

const EMPTY_STATE: LearnerState = {
  profile: null,
  progress: {},
  savedWords: {},
};

let cachedRaw: string | null = null;
let cachedState: LearnerState = EMPTY_STATE;

export function readLearnerState(): LearnerState {
  if (typeof window === "undefined") return EMPTY_STATE;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      cachedRaw = null;
      cachedState = EMPTY_STATE;
      return EMPTY_STATE;
    }
    if (raw === cachedRaw) return cachedState;
    const parsed = JSON.parse(raw) as Partial<LearnerState>;
    cachedRaw = raw;
    cachedState = {
      profile: parsed.profile ?? null,
      progress: parsed.progress ?? {},
      savedWords: parsed.savedWords ?? {},
    };
    return cachedState;
  } catch {
    return EMPTY_STATE;
  }
}

export function writeLearnerState(next: LearnerState): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    window.dispatchEvent(new CustomEvent(EVENT_NAME));
  } catch {
    // Ignore storage quota errors in private browsing.
  }
}

export function subscribeLearnerState(cb: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY) cb();
  };
  window.addEventListener(EVENT_NAME, cb);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(EVENT_NAME, cb);
    window.removeEventListener("storage", onStorage);
  };
}

async function postToSheet(payload: Record<string, unknown>): Promise<void> {
  try {
    await fetch("/api/sheet", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
  } catch {
    // Local state is already updated; sheet sync is best-effort.
  }
}

export async function signInLearner(email: string, displayName: string): Promise<LearnerProfile> {
  const cleanEmail = email.trim().toLowerCase();
  const cleanName = displayName.trim() || cleanEmail.split("@")[0];
  const profile: LearnerProfile = { email: cleanEmail, display_name: cleanName };

  const current = readLearnerState();
  const next: LearnerState = { ...current, profile };
  writeLearnerState(next);

  await postToSheet({ action: "login", email: cleanEmail, display_name: cleanName });

  // Pull any existing progress/saved words from the sheet if connected.
  try {
    const res = await fetch(`/api/sheet?action=learner&email=${encodeURIComponent(cleanEmail)}`);
    const json = (await res.json()) as {
      mode?: string;
      data?: {
        profile?: LearnerProfile;
        progress?: LessonProgress[];
        saved_words?: { concept_id: string; passage_code: string; box: number; next_review_at: string }[];
      };
    };
    if (json.mode === "sheet" && json.data) {
      const merged = readLearnerState();
      if (json.data.profile) merged.profile = json.data.profile;
      for (const p of json.data.progress ?? []) {
        merged.progress[p.passage_code] = p;
      }
      writeLearnerState(merged);
    }
  } catch {
    // Ignore when running in local-only mode.
  }

  return profile;
}

export function signOutLearner(): void {
  const current = readLearnerState();
  writeLearnerState({ ...current, profile: null });
}

export function recordLessonProgress(
  passageCode: string,
  status: ProgressStatus,
  quizScore?: number | null,
): void {
  const current = readLearnerState();
  const prev = current.progress[passageCode];
  const bestScore =
    quizScore != null
      ? prev?.quiz_score != null
        ? Math.max(prev.quiz_score, quizScore)
        : quizScore
      : (prev?.quiz_score ?? null);
  const finalStatus: ProgressStatus = prev?.status === "done" ? "done" : status;

  const entry: LessonProgress = {
    passage_code: passageCode,
    status: finalStatus,
    quiz_score: bestScore,
    updated_at: new Date().toISOString(),
  };

  writeLearnerState({
    ...current,
    progress: { ...current.progress, [passageCode]: entry },
  });

  if (current.profile?.email) {
    void postToSheet({
      action: "progress",
      email: current.profile.email,
      passage_code: passageCode,
      status: finalStatus,
      quiz_score: bestScore,
    });
  }
}

export function saveLearnerWord(word: SavedWord): void {
  const current = readLearnerState();
  writeLearnerState({
    ...current,
    savedWords: { ...current.savedWords, [word.concept_id]: word },
  });
  if (current.profile?.email) {
    void postToSheet({
      action: "save_word",
      email: current.profile.email,
      concept_id: word.concept_id,
      passage_code: word.passage_code,
      box: word.box,
      next_review_at: word.next_review_at,
    });
  }
}

export function removeLearnerWord(conceptId: string): void {
  const current = readLearnerState();
  const nextWords = { ...current.savedWords };
  delete nextWords[conceptId];
  writeLearnerState({ ...current, savedWords: nextWords });
  if (current.profile?.email) {
    void postToSheet({
      action: "remove_word",
      email: current.profile.email,
      concept_id: conceptId,
    });
  }
}
