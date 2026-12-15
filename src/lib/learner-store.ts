"use client";

import type { LearnerProfile, LessonProgress, ProgressStatus, SavedWord } from "./types";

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

    const reg = rawReg ? (JSON.parse(rawReg) as Record<string, AccountBucket>) : {};
    const bucketKey = activeKey || GUEST_KEY;
    const bucket = reg[bucketKey];

    cachedSig = sig;
    cachedState = {
      profile: activeKey ? { username: bucket?.username ?? activeKey } : null,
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

async function postToSheet(payload: Record<string, unknown>): Promise<{ mode?: string; data?: Record<string, unknown> } | null> {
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

  // Check remote Apps Script DB if configured
  try {
    const res = await fetch(`/api/sheet?action=check_username&username=${encodeURIComponent(key)}`);
    const json = (await res.json()) as { mode?: string; data?: { exists?: boolean } };
    if (json.mode === "sheet" && json.data && typeof json.data.exists === "boolean") {
      return !json.data.exists;
    }
  } catch {
    // Fall back to local registry
  }

  const reg = readRegistry();
  return !Object.prototype.hasOwnProperty.call(reg, key);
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

  await postToSheet({ action: "register", username: display });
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
        profile?: LearnerProfile;
        progress?: LessonProgress[];
      };
    };
    if (json.mode === "sheet" && json.data) {
      if (json.data.exists === false) {
        return { ok: false, error: `Username "${display}" was not found. Create it first.` };
      }
      const existing = reg[key] ?? { username: json.data.profile?.username ?? display, progress: {}, savedWords: {} };
      for (const p of json.data.progress ?? []) {
        existing.progress[p.passage_code] = p;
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

export function recordLessonProgress(
  passageCode: string,
  status: ProgressStatus,
  quizScore?: number | null,
): void {
  const { reg, key, bucket } = getOrCreateBucket();
  const prev = bucket.progress[passageCode];
  const bestScore =
    quizScore != null
      ? prev?.quiz_score != null
        ? Math.max(prev.quiz_score, quizScore)
        : quizScore
      : (prev?.quiz_score ?? null);
  const finalStatus: ProgressStatus = prev?.status === "done" ? "done" : status;

  bucket.progress[passageCode] = {
    passage_code: passageCode,
    status: finalStatus,
    quiz_score: bestScore,
    updated_at: new Date().toISOString(),
  };
  writeRegistry(reg);

  if (key !== GUEST_KEY) {
    void postToSheet({
      action: "progress",
      username: bucket.username,
      passage_code: passageCode,
      status: finalStatus,
      quiz_score: bestScore,
    });
  }
}

export function saveLearnerWord(word: SavedWord): void {
  const { reg, key, bucket } = getOrCreateBucket();
  bucket.savedWords[word.concept_id] = word;
  writeRegistry(reg);

  if (key !== GUEST_KEY) {
    void postToSheet({
      action: "save_word",
      username: bucket.username,
      concept_id: word.concept_id,
      passage_code: word.passage_code,
      box: word.box,
      next_review_at: word.next_review_at,
    });
  }
}

export function removeLearnerWord(conceptId: string): void {
  const { reg, key, bucket } = getOrCreateBucket();
  delete bucket.savedWords[conceptId];
  writeRegistry(reg);

  if (key !== GUEST_KEY) {
    void postToSheet({
      action: "remove_word",
      username: bucket.username,
      concept_id: conceptId,
    });
  }
}
