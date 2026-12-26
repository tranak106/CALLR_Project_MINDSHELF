"use client";

import type { LearnerProfile, LessonProgress, MedalTier, ProgressStatus, SavedWord } from "./types";
import { computeMedal, higherMedal, MEDAL_THRESHOLDS } from "./quiz";
import { PRACTICE_ONLY, stampLevel } from "./journal";

const REGISTRY_KEY = "ms-accounts-v1";
const ACTIVE_KEY = "ms-active-user-v1";
const GUEST_KEY = "__guest__";
const EVENT_NAME = "ms-learner-state-change";

export interface LearnerState {
  profile: LearnerProfile | null;
  progress: Record<string, LessonProgress>;
  savedWords: Record<string, SavedWord>;
}

interface AccountBucket {
  username: string;
  progress: Record<string, LessonProgress>;
  savedWords: Record<string, SavedWord>;
}

const EMPTY_STATE: LearnerState = {
  profile: null,
  progress: {},
  savedWords: {},
};

let cachedSig = "";
let cachedState: LearnerState = EMPTY_STATE;

export function normaliseUsername(raw: string): string {
  return raw.trim().toLowerCase();
}

export function validateUsername(raw: string): string | null {
  const u = raw.trim();
  if (u.length < 3 || u.length > 24) return "Username must be 3–24 characters.";
  if (!/^[a-zA-Z0-9_-]+$/.test(u)) {
    return "Use only letters, numbers, underscores (_), or hyphens (-).";
  }
  return null;
}

function readRegistry(): Record<string, AccountBucket> {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(REGISTRY_KEY);
    return raw ? (JSON.parse(raw) as Record<string, AccountBucket>) : {};
  } catch {
    return {};
  }
}

function writeRegistry(reg: Record<string, AccountBucket>): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(REGISTRY_KEY, JSON.stringify(reg));
    window.dispatchEvent(new CustomEvent(EVENT_NAME));
  } catch {
    // Ignore quota errors in private browsing.
  }
}

function readActiveKey(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(ACTIVE_KEY);
  } catch {
    return null;
  }
}

function writeActiveKey(key: string | null): void {
  if (typeof window === "undefined") return;
  try {
    if (key) window.localStorage.setItem(ACTIVE_KEY, key);
    else window.localStorage.removeItem(ACTIVE_KEY);
    window.dispatchEvent(new CustomEvent(EVENT_NAME));
  } catch {
    // Ignore quota errors.
  }
}

export function readLearnerState(): LearnerState {
  if (typeof window === "undefined") return EMPTY_STATE;
  try {
    const rawReg = window.localStorage.getItem(REGISTRY_KEY) ?? "";
    const activeKey = window.localStorage.getItem(ACTIVE_KEY) ?? "";
    const sig = `${activeKey}::${rawReg}`;
    if (sig === cachedSig) return cachedState;

    if (!activeKey) {
      cachedSig = sig;
      cachedState = EMPTY_STATE;
      return cachedState;
    }

    const reg = rawReg ? (JSON.parse(rawReg) as Record<string, AccountBucket>) : {};
    const bucket = reg[activeKey];

    cachedSig = sig;
    cachedState = {
      profile: { username: bucket?.username ?? activeKey },
      progress: bucket?.progress ?? {},
      savedWords: bucket?.savedWords ?? {},
    };
    return cachedState;
  } catch {
    return EMPTY_STATE;
  }
}

export function subscribeLearnerState(cb: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const onStorage = (e: StorageEvent) => {
    if (e.key === REGISTRY_KEY || e.key === ACTIVE_KEY) cb();
  };
  window.addEventListener(EVENT_NAME, cb);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(EVENT_NAME, cb);
    window.removeEventListener("storage", onStorage);
  };
}

async function postToSheet(
  payload: Record<string, unknown>,
): Promise<{ mode?: string; data?: Record<string, unknown> } | null> {
  try {
    const res = await fetch("/api/sheet", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    return (await res.json()) as { mode?: string; data?: Record<string, unknown> };
  } catch {
    return null;
  }
}

/**
 * Checks whether a username is available (not taken in Apps Script database or local registry).
 */
export async function checkUsernameAvailable(rawUsername: string): Promise<boolean> {
  const key = normaliseUsername(rawUsername);
  if (!key) return false;

  const reg = readRegistry();
  if (Object.prototype.hasOwnProperty.call(reg, key)) {
    return false;
  }

  // Also check remote Apps Script DB if configured
  try {
    const res = await fetch(`/api/sheet?action=learner&username=${encodeURIComponent(key)}`);
    const json = (await res.json()) as {
      mode?: string;
      data?: {
        exists?: boolean;
        progress?: unknown[];
        saved_words?: unknown[];
      };
    };
    if (json.mode === "sheet" && json.data) {
      if (typeof json.data.exists === "boolean") {
        return !json.data.exists;
      }
      const hasRemoteHistory =
        (Array.isArray(json.data.progress) && json.data.progress.length > 0) ||
        (Array.isArray(json.data.saved_words) && json.data.saved_words.length > 0);
      if (hasRemoteHistory) return false;
    }
  } catch {
    // Fall back to local registry check above
  }

  return true;
}

/**
 * Registers a brand-new unique username (rejects if already taken).
 * Migrates any guest progress/saved words into the new account.
 */
export async function registerUsername(
  rawUsername: string,
): Promise<{ ok: true; profile: LearnerProfile } | { ok: false; error: string }> {
  const validationError = validateUsername(rawUsername);
  if (validationError) return { ok: false, error: validationError };

  const display = rawUsername.trim();
  const key = normaliseUsername(display);

  const available = await checkUsernameAvailable(key);
  if (!available) {
    return {
      ok: false,
      error: `Username "${display}" is already taken. Please choose another one, or sign in if it's yours.`,
    };
  }

  const reg = readRegistry();
  const guest = reg[GUEST_KEY];
  reg[key] = {
    username: display,
    progress: guest ? { ...guest.progress } : {},
    savedWords: guest ? { ...guest.savedWords } : {},
  };
  delete reg[GUEST_KEY];
  writeRegistry(reg);
  writeActiveKey(key);

  await postToSheet({
    action: "register",
    learnerId: display,
    username: display,
    nickname: display,
  });
  return { ok: true, profile: { username: display } };
}

/**
 * Signs in an existing learner by username.
 */
export async function signInUsername(
  rawUsername: string,
): Promise<{ ok: true; profile: LearnerProfile } | { ok: false; error: string }> {
  const validationError = validateUsername(rawUsername);
  if (validationError) return { ok: false, error: validationError };

  const display = rawUsername.trim();
  const key = normaliseUsername(display);
  const reg = readRegistry();

  // Check remote Apps Script first if configured
  try {
    const res = await fetch(`/api/sheet?action=learner&username=${encodeURIComponent(key)}`);
    const json = (await res.json()) as {
      mode?: string;
      data?: {
        exists?: boolean;
        profile?: { username?: string; nickname?: string; learnerId?: string };
        progress?: LessonProgress[];
      };
    };
    if (json.mode === "sheet" && json.data) {
      const hasLocal = Boolean(reg[key]);
      const hasRemoteProgress = Array.isArray(json.data.progress) && json.data.progress.length > 0;
      if (json.data.exists === false || (!hasLocal && !hasRemoteProgress && json.data.exists !== true)) {
        return { ok: false, error: `Username "${display}" was not found. Switch to "Create username" to register it.` };
      }
      const resolvedName =
        json.data.profile?.nickname ?? json.data.profile?.username ?? json.data.profile?.learnerId ?? display;
      const existing = reg[key] ?? { username: resolvedName, progress: {}, savedWords: {} };
      for (const p of json.data.progress ?? []) {
        const prev = existing.progress[p.passage_code];
        const mergedScore =
          p.quiz_score != null
            ? prev?.quiz_score != null
              ? Math.max(prev.quiz_score, p.quiz_score)
              : p.quiz_score
            : (prev?.quiz_score ?? null);
        existing.progress[p.passage_code] = {
          ...prev,
          ...p,
          quiz_score: mergedScore,
          medal: higherMedal(prev?.medal, mergedScore != null ? computeMedal(mergedScore) : null),
          checkpoints_completed: prev?.checkpoints_completed || p.status === "done",
        };
      }
      reg[key] = existing;
      writeRegistry(reg);
      writeActiveKey(key);
      return { ok: true, profile: { username: existing.username } };
    }
  } catch {
    // Fall back to local registry
  }

  if (!reg[key]) {
    return { ok: false, error: `Username "${display}" was not found. Switch to "Create username" to register it.` };
  }
  writeActiveKey(key);
  return { ok: true, profile: { username: reg[key].username } };
}

export function signOutLearner(): void {
  writeActiveKey(null);
}

function getOrCreateBucket(): { reg: Record<string, AccountBucket>; key: string; bucket: AccountBucket } {
  const reg = readRegistry();
  const active = readActiveKey();
  const key = active || GUEST_KEY;
  if (!reg[key]) {
    reg[key] = { username: active ?? GUEST_KEY, progress: {}, savedWords: {} };
  }
  return { reg, key, bucket: reg[key] };
}

function deriveThemeCode(passageCode: string): string {
  const prefix = passageCode.replace(/[^A-Za-z]/g, "").slice(0, 3).toUpperCase();
  return prefix || "GEN";
}

export function recordLessonProgress(
  passageCode: string,
  status: ProgressStatus,
  quizScore?: number | null,
): void {
  if (!passageCode || !readActiveKey()) return;
  const { reg, key, bucket } = getOrCreateBucket();
  const prev = bucket.progress[passageCode];
  const bestScore =
    quizScore != null
      ? prev?.quiz_score != null
        ? Math.max(prev.quiz_score, quizScore)
        : quizScore
      : (prev?.quiz_score ?? null);
  const finalStatus: ProgressStatus = prev?.status === "done" ? "done" : status;
  const bestMedal = higherMedal(prev?.medal, bestScore != null ? computeMedal(bestScore) : null);

  bucket.progress[passageCode] = {
    ...prev,
    passage_code: passageCode,
    status: finalStatus,
    quiz_score: bestScore,
    medal: bestMedal,
    updated_at: new Date().toISOString(),
  };
  writeRegistry(reg);

  // Only post remote Learn open once per lesson first visit so we don't spam Attempts on every render
  if (key !== GUEST_KEY && !prev) {
    void postToSheet({
      action: "progress",
      learnerId: bucket.username,
      username: bucket.username,
      themeCode: deriveThemeCode(passageCode),
      passageCode,
      passage_code: passageCode,
      section: "Learn",
      status: finalStatus,
      quiz_score: bestScore,
      score: bestScore,
      completed: false,
    });
  }
}

/**
 * Marks all inline Learn scene checkpoints complete for a lesson, permanently unlocking
 * the Practice tab for this learner and syncing `Section: "Learn"` to Apps Script.
 */
export function recordCheckpointsCompleted(passageCode: string): void {
  if (!passageCode || !readActiveKey()) return;
  const { reg, key, bucket } = getOrCreateBucket();
  const prev = bucket.progress[passageCode];
  if (prev?.checkpoints_completed) return;

  bucket.progress[passageCode] = {
    ...prev,
    passage_code: passageCode,
    status: prev?.status === "done" ? "done" : "reading",
    quiz_score: prev?.quiz_score ?? null,
    medal: prev?.medal ?? null,
    checkpoints_completed: true,
    updated_at: new Date().toISOString(),
  };
  writeRegistry(reg);

  if (key !== GUEST_KEY) {
    void postToSheet({
      action: "saveProgress",
      learnerId: bucket.username,
      username: bucket.username,
      themeCode: deriveThemeCode(passageCode),
      passageCode,
      passage_code: passageCode,
      section: "Learn",
      status: "reading",
      completed: true,
    });
  }
}

/**
 * Records a 10-question Practice Test submission (or a retry-missed update).
 * - Keeps highest `quiz_score` and highest `medal` (Gold 100%, Silver >=80%, Bronze >=70%).
 * - Marks lesson `"done"` once best score reaches Bronze (>=70%).
 * - Stores `missed_question_ids` so incorrect/imperfect items stay marked for repeated practice.
 */
export function recordPracticeAttempt(
  passageCode: string,
  result: { percentage: number; medal: MedalTier; missedIds: string[] },
): void {
  if (!passageCode || !readActiveKey()) return;
  const { reg, key, bucket } = getOrCreateBucket();
  const prev = bucket.progress[passageCode];

  const bestScore =
    prev?.quiz_score != null ? Math.max(prev.quiz_score, result.percentage) : result.percentage;
  const bestMedal = higherMedal(prev?.medal, result.medal ?? computeMedal(bestScore));
  const passed = bestScore >= MEDAL_THRESHOLDS.bronze;
  const finalStatus: ProgressStatus = prev?.status === "done" || passed ? "done" : "reading";
  const attempts = (prev?.attempts ?? 0) + 1;

  bucket.progress[passageCode] = {
    ...prev,
    passage_code: passageCode,
    status: finalStatus,
    quiz_score: bestScore,
    medal: bestMedal,
    attempts,
    checkpoints_completed: true,
    missed_question_ids: result.missedIds,
    updated_at: new Date().toISOString(),
  };
  writeRegistry(reg);

  if (key !== GUEST_KEY) {
    void postToSheet({
      action: "saveProgress",
      learnerId: bucket.username,
      username: bucket.username,
      themeCode: deriveThemeCode(passageCode),
      passageCode,
      passage_code: passageCode,
      section: "Practise",
      status: finalStatus,
      score: bestScore,
      scorePercent: bestScore,
      quiz_score: bestScore,
      medal: bestMedal,
      attempts,
      completed: finalStatus === "done",
    });
  }
}

/**
 * Records the result of a lesson's in-clip review (replaces the Practice Test).
 * Keeps the highest score and medal; a stamp is earned from 70% and is never taken away.
 */
export function recordReviewResult(passageCode: string, score: number, maxScore: number): void {
  if (!passageCode || !readActiveKey()) return;
  const { reg, key, bucket } = getOrCreateBucket();
  const prev = bucket.progress[passageCode];

  // Round down so that 69.9% never counts as a pass.
  const percentage = Math.min(100, Math.max(0, Math.floor((score / maxScore) * 100 + 1e-9)));
  const bestScore = Math.max(prev?.quiz_score ?? 0, percentage);
  const bestMedal = higherMedal(prev?.medal, computeMedal(bestScore));
  const stamp = Boolean(prev?.stamp) || percentage >= MEDAL_THRESHOLDS.bronze;
  const stampDate = prev?.stamp_date ?? (stamp ? new Date().toISOString() : undefined);
  const finalStatus: ProgressStatus = prev?.status === "done" || stamp ? "done" : "reading";
  // Journal stamp level. The date moves only when the level goes up.
  const level = PRACTICE_ONLY.has(passageCode) ? 0 : stampLevel(bestScore);
  const masteredAt =
    level > stampLevel(prev?.quiz_score) ? new Date().toISOString() : (prev?.mastered_at ?? stampDate);
  const attempts = (prev?.attempts ?? 0) + 1;

  bucket.progress[passageCode] = {
    ...prev,
    passage_code: passageCode,
    status: finalStatus,
    quiz_score: bestScore,
    medal: bestMedal,
    stamp,
    stamp_date: stampDate,
    mastered_at: masteredAt,
    attempts,
    checkpoints_completed: true,
    missed_question_ids: [],
    updated_at: new Date().toISOString(),
  };
  writeRegistry(reg);

  if (key !== GUEST_KEY) {
    void postToSheet({
      action: "saveProgress",
      learnerId: bucket.username,
      username: bucket.username,
      themeCode: deriveThemeCode(passageCode),
      passageCode,
      passage_code: passageCode,
      section: "Review",
      status: finalStatus,
      score: bestScore,
      scorePercent: bestScore,
      quiz_score: bestScore,
      reviewScore: bestScore / 5,
      stamp: stamp ? "Y" : "N",
      stampDate: stampDate ?? "",
      stampLevel: level,
      masteredAt: level ? (masteredAt ?? "") : "",
      medal: bestMedal,
      attempts,
      completed: finalStatus === "done",
    });
  }
}

export function saveLearnerWord(word: SavedWord): void {
  if (!readActiveKey()) return;
  const { reg, key, bucket } = getOrCreateBucket();
  bucket.savedWords[word.concept_id] = word;
  writeRegistry(reg);

  if (key !== GUEST_KEY) {
    void postToSheet({
      action: "save_word",
      learnerId: bucket.username,
      username: bucket.username,
      concept_id: word.concept_id,
      vocabId: word.concept_id,
      passage_code: word.passage_code,
      passageCode: word.passage_code,
      box: word.box,
      next_review_at: word.next_review_at,
    });
  }
}

export function removeLearnerWord(conceptId: string): void {
  if (!readActiveKey()) return;
  const { reg, key, bucket } = getOrCreateBucket();
  delete bucket.savedWords[conceptId];
  writeRegistry(reg);

  if (key !== GUEST_KEY) {
    void postToSheet({
      action: "remove_word",
      learnerId: bucket.username,
      username: bucket.username,
      concept_id: conceptId,
    });
  }
}
