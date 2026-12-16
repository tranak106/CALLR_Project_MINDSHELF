"use client";

import { useSyncExternalStore } from "react";
import Link from "next/link";
import type { Lesson, MedalTier } from "@/lib/types";
import {
  readLearnerState,
  signOutLearner,
  subscribeLearnerState,
} from "@/lib/learner-store";
import { computeMedal } from "@/lib/quiz";
import { isCardDue } from "@/lib/leitner";

const SERVER_SNAPSHOT = { profile: null, progress: {}, savedWords: {} };

const MEDAL_LABEL: Record<Exclude<MedalTier, null>, string> = {
  gold: "Gold",
  silver: "Silver",
  bronze: "Bronze",
};

export function ProfileDashboard({ lessons }: { lessons: Lesson[] }) {
  const learner = useSyncExternalStore(
    subscribeLearnerState,
    readLearnerState,
    () => SERVER_SNAPSHOT,
  );

  const progressValues = Object.values(learner.progress);
  const completedCount = progressValues.filter((p) => p.status === "done").length;
  const scored = progressValues.filter((p) => p.quiz_score != null);
  const avgScore =
    scored.length > 0
      ? Math.round(scored.reduce((sum, p) => sum + (p.quiz_score ?? 0), 0) / scored.length)
      : null;

  let goldCount = 0;
  let silverCount = 0;
  let bronzeCount = 0;
  for (const p of progressValues) {
    const medal = p.medal ?? (p.quiz_score != null ? computeMedal(p.quiz_score) : null);
    if (medal === "gold") goldCount += 1;
    else if (medal === "silver") silverCount += 1;
    else if (medal === "bronze") bronzeCount += 1;
  }

  const savedCards = Object.values(learner.savedWords);
  const dueCount = savedCards.filter((c) => isCardDue(c.next_review_at)).length;

  return (
    <div className="mt-8 space-y-8">
      {/* Account header card */}
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-rule-strong bg-panel p-6">
        {learner.profile ? (
          <>
            <div>
              <p className="label">Signed in as</p>
              <p className="mt-1 font-display text-3xl">@{learner.profile.username}</p>
            </div>
            <button
              type="button"
              onClick={signOutLearner}
              className="label rounded-full border border-rule-strong bg-bg px-4 py-2 text-ink hover:border-ink"
            >
              Sign out
            </button>
          </>
        ) : (
          <>
            <div>
              <p className="label">Guest session</p>
              <p className="mt-1 font-display text-2xl">
                Pick a username to keep your progress organized.
              </p>
            </div>
            <Link
              href="/login"
              className="rounded-full bg-accent px-5 py-2.5 text-sm font-medium text-on-accent hover:opacity-90"
            >
              Choose username →
            </Link>
          </>
        )}
      </section>

      {/* Stats row */}
      <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-lg border hairline bg-panel p-5">
          <dt className="label">Lessons completed</dt>
          <dd className="mt-2 font-display text-4xl">
            {completedCount} <span className="text-xl text-muted">/ {lessons.length}</span>
          </dd>
        </div>
        <div className="rounded-lg border hairline bg-panel p-5">
          <dt className="label">Average practice score</dt>
          <dd className="mt-2 font-display text-4xl">
            {avgScore != null ? `${avgScore}%` : "—"}
          </dd>
        </div>
        <div className="rounded-lg border hairline bg-panel p-5">
          <dt className="label">Accomplishments</dt>
          <dd className="mt-2 font-display text-3xl">
            {goldCount}G · {silverCount}S · {bronzeCount}B
          </dd>
          <p className="mt-1 font-mono text-[0.7rem] text-muted">
            Gold 100% · Silver 80% · Bronze 70%
          </p>
        </div>
        <div className="rounded-lg border hairline bg-panel p-5">
          <dt className="label">Saved flashcards</dt>
          <dd className="mt-2 font-display text-4xl">
            {savedCards.length}{" "}
            <span className="font-mono text-xs text-muted">({dueCount} due)</span>
          </dd>
          <Link
            href="/review"
            className="label mt-2 inline-block underline underline-offset-4 hover:text-ink"
          >
            Open review deck →
          </Link>
        </div>
      </dl>

      {/* Lesson progress catalogue */}
      <section aria-labelledby="progress-list-heading">
        <div className="flex items-baseline justify-between gap-4">
          <h2 id="progress-list-heading" className="text-3xl">
            Lesson progress
          </h2>
          <Link href="/" className="label hover:text-ink">
            Browse shelves →
          </Link>
        </div>

        <ul className="mt-4 divide-y hairline border-y hairline">
          {lessons.map((l) => {
            const p = learner.progress[l.passage_code];
            const status = p?.status ?? "unread";
            const medal = p?.medal ?? (p?.quiz_score != null ? computeMedal(p.quiz_score) : null);
            const missedCount = p?.missed_question_ids?.length ?? 0;

            return (
              <li
                key={l.passage_code}
                className="flex flex-wrap items-center justify-between gap-4 py-4"
              >
                <div className="min-w-0">
                  <p className="label">
                    {l.passage_code} · {l.theme_slug} ·{" "}
                    {status === "done"
                      ? "✓ Completed"
                      : status === "reading"
                        ? "In progress"
                        : "Unread"}
                    {p?.quiz_score != null ? ` · Best practice ${p.quiz_score}%` : ""}
                    {medal ? ` · ${MEDAL_LABEL[medal]} medal` : ""}
                    {missedCount > 0 ? ` · ${missedCount} marked for practice` : ""}
                  </p>
                  <Link
                    href={`/read/${l.slug}`}
                    className="mt-1 block font-display text-2xl hover:underline underline-offset-4"
                  >
                    {l.short_title}
                  </Link>
                </div>
                <Link
                  href={`/read/${l.slug}`}
                  className="label shrink-0 rounded-full border border-rule-strong bg-panel px-4 py-2 text-ink hover:border-ink"
                >
                  {status === "unread" ? "Start →" : missedCount > 0 ? "Retry marked →" : "Open →"}
                </Link>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
