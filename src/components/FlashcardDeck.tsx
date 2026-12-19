"use client";

import { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { isCardDue, LEITNER_INTERVAL_DAYS, reviewCard, type LeitnerBox } from "@/lib/leitner";
import {
  readLearnerState,
  removeLearnerWord,
  saveLearnerWord,
  subscribeLearnerState,
} from "@/lib/learner-store";
import type { SavedWord } from "@/lib/types";

const SERVER_SNAPSHOT = { profile: null, progress: {}, savedWords: {} };
const BOXES: LeitnerBox[] = [1, 2, 3, 4, 5];
const BOX_NAMES: Record<LeitnerBox, string> = {
  1: "New",
  2: "Learning",
  3: "Reviewing",
  4: "Familiar",
  5: "Mastered",
};

export function FlashcardDeck() {
  const learner = useSyncExternalStore(
    subscribeLearnerState,
    readLearnerState,
    () => SERVER_SNAPSHOT,
  );
  const [practiceAll, setPracticeAll] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const [showVi, setShowVi] = useState(false);
  const [reviewedCount, setReviewedCount] = useState(0);
  const [sessionIdx, setSessionIdx] = useState(0);

  const allCards = Object.values(learner.savedWords).sort((a, b) =>
    a.next_review_at.localeCompare(b.next_review_at),
  );
  const dueCards = allCards.filter((c) => isCardDue(c.next_review_at));
  const queue = practiceAll ? allCards : dueCards;
  const current: SavedWord | undefined = queue[sessionIdx % Math.max(1, queue.length)];

  const boxCounts = BOXES.map((b) => allCards.filter((c) => c.box === b).length);

  const handleGrade = (correct: boolean) => {
    if (!current) return;
    const outcome = reviewCard(current.box, correct);
    saveLearnerWord({
      ...current,
      box: outcome.box,
      next_review_at: outcome.next_review_at,
    });
    setReviewedCount((n) => n + 1);
    setRevealed(false);
    setShowVi(false);
    if (practiceAll) {
      setSessionIdx((i) => i + 1);
    } else {
      setSessionIdx(0);
    }
  };

  if (!learner.profile) {
    return (
      <div className="mt-10 rounded-lg border border-rule-strong bg-panel p-8 text-center">
        <p className="label">Account required</p>
        <h2 className="mt-2 text-3xl">Sign in to review flashcards.</h2>
        <p className="mx-auto mt-3 max-w-[52ch] text-sm text-muted">
          Only logged-in accounts can save vocabulary concepts and track Leitner spaced-repetition
          accomplishments.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/login?next=/review"
            className="inline-flex items-center gap-2 rounded-full bg-accent px-5 py-2.5 text-sm font-medium text-on-accent hover:opacity-90"
          >
            Sign in or create account →
          </Link>
          <Link
            href="/"
            className="label rounded-full border border-rule-strong bg-bg px-4 py-2.5 text-ink hover:border-ink"
          >
            ← Back to library
          </Link>
        </div>
      </div>
    );
  }

  if (allCards.length === 0) {
    return (
      <div className="mt-10 rounded-lg border border-rule-strong bg-panel p-8 text-center">
        <p className="label">No saved words yet</p>
        <h2 className="mt-2 text-3xl">Your flashcard box is empty.</h2>
        <p className="mx-auto mt-3 max-w-[52ch] text-sm text-muted">
          Open any lesson from the library and tap an underlined concept in the subtitles to save it
          here for Leitner spaced-repetition review.
        </p>
        <Link
          href="/"
          className="mt-6 inline-flex items-center gap-2 rounded-full bg-accent px-5 py-2.5 text-sm font-medium text-on-accent hover:opacity-90"
        >
          Browse the shelves →
        </Link>
      </div>
    );
  }

  return (
    <div className="mt-8 space-y-6">
      {/* Leitner 5-box summary */}
      <div className="grid grid-cols-5 gap-2">
        {BOXES.map((b, i) => (
          <div key={b} className="rounded-md border hairline bg-panel p-3 text-center">
            <p className="label">{BOX_NAMES[b]}</p>
            <p className="mt-1 font-mono text-lg">{boxCounts[i]}</p>
            <p className="font-mono text-[0.65rem] text-muted">{LEITNER_INTERVAL_DAYS[b]}d</p>
          </div>
        ))}
      </div>

      {/* Mode toggle */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-y hairline py-3">
        <p className="label">
          {dueCards.length} due now · {allCards.length} total saved
          {reviewedCount > 0 ? ` · ${reviewedCount} reviewed this session` : ""}
        </p>
        <button
          type="button"
          onClick={() => {
            setPracticeAll((v) => !v);
            setRevealed(false);
            setShowVi(false);
            setSessionIdx(0);
          }}
          className="label rounded-full border border-rule-strong bg-panel px-3.5 py-1.5 text-ink hover:border-ink"
        >
          {practiceAll ? "Show due cards only" : "Practice all saved cards"}
        </button>
      </div>

      {/* Active card */}
      {current ? (
        <article
          aria-label={`Flashcard for ${current.headword}`}
          className="rounded-lg border border-rule-strong bg-panel p-6 sm:p-8"
        >
          <div className="flex items-center justify-between gap-3">
            <span className="label">
              {BOX_NAMES[current.box]} ({current.box}/5) · {current.passage_code}
            </span>
            <button
              type="button"
              onClick={() => {
                removeLearnerWord(current.concept_id);
                setRevealed(false);
              }}
              className="label hover:text-accent-ink"
            >
              Remove
            </button>
          </div>

          <div className="py-8 text-center">
            <p className="label">{current.part_of_speech}</p>
            <h2 className="mt-2 font-display text-4xl sm:text-5xl">{current.headword}</h2>
          </div>

          {!revealed ? (
            <div className="flex justify-center">
              <button
                type="button"
                onClick={() => setRevealed(true)}
                className="rounded-full bg-accent px-6 py-2.5 text-sm font-medium text-on-accent hover:opacity-90"
              >
                Show meaning
              </button>
            </div>
          ) : (
            <div className="space-y-4 border-t hairline pt-6">
              <p className="text-base leading-relaxed">{current.definition_en}</p>

              {current.definition_vi ? (
                <div>
                  <button
                    type="button"
                    onClick={() => setShowVi((v) => !v)}
                    aria-expanded={showVi}
                    className="label underline underline-offset-4 hover:text-ink"
                  >
                    {showVi ? "Hide Vietnamese" : "Show Vietnamese"}
                  </button>
                  {showVi ? (
                    <p className="mt-2 rounded-md border hairline bg-bg px-3.5 py-2.5 text-sm text-muted">
                      {current.definition_vi}
                    </p>
                  ) : null}
                </div>
              ) : null}

              {current.example_en ? (
                <blockquote className="border-l-2 border-rule-strong pl-3.5 text-sm italic text-muted">
                  &ldquo;{current.example_en}&rdquo;
                </blockquote>
              ) : null}

              <div className="flex flex-wrap items-center justify-center gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => handleGrade(false)}
                  className="rounded-full border border-rule-strong bg-bg px-5 py-2.5 text-sm font-medium text-ink hover:border-ink"
                >
                  Missed → {BOX_NAMES[1]}
                </button>
                <button
                  type="button"
                  onClick={() => handleGrade(true)}
                  className="rounded-full bg-accent px-5 py-2.5 text-sm font-medium text-on-accent hover:opacity-90"
                >
                  Knew it → {BOX_NAMES[Math.min(5, current.box + 1) as LeitnerBox]}
                </button>
              </div>
            </div>
          )}
        </article>
      ) : (
        <div className="rounded-lg border border-rule-strong bg-panel p-8 text-center">
          <p className="label">All caught up</p>
          <h2 className="mt-2 text-3xl">No flashcards due right now.</h2>
          <p className="mt-2 text-sm text-muted">
            You have {allCards.length} saved {allCards.length === 1 ? "word" : "words"} scheduled for
            future review.
          </p>
          <button
            type="button"
            onClick={() => setPracticeAll(true)}
            className="mt-5 rounded-full border border-rule-strong bg-bg px-5 py-2 text-sm font-medium text-ink hover:border-ink"
          >
            Practice all saved cards anyway
          </button>
        </div>
      )}
    </div>
  );
}
