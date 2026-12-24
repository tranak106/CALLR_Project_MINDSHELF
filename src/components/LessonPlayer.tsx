"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import type { Lesson, MedalTier, VocabItem } from "@/lib/types";
import {
  readLearnerState,
  recordCheckpointsCompleted,
  recordLessonProgress,
  recordPracticeAttempt,
  recordReviewResult,
  removeLearnerWord,
  saveLearnerWord,
  subscribeLearnerState,
} from "@/lib/learner-store";
import { MEDAL_THRESHOLDS, scoreQuiz, type QuizAnswer } from "@/lib/quiz";
import { SceneVisual } from "./SceneVisual";
import { QuestionCard } from "./QuestionCard";
import { VocabText } from "./VocabText";
import { VocabPopover } from "./VocabPopover";

const INTERACTIVE_LESSONS = new Set([
  "SCI01",
  "SCI02",
  "SCI03",
  "EDU01",
  "SCI04",
  "EDU02",
  "ENV01",
  "ENV02",
  "HIS01",
  "MAT01",
  "SOC01",
]);

// Lessons whose in-clip review replaces the Practice Test.
const REVIEW_LESSONS = new Set(["SCI01", "SCI02", "SCI03","SCI04", "MAT01","ENV01","ENV02","EDU01","EDU02","HIS01","SOC01"]);

type FontSizeKey = "sm" | "md" | "lg";

const FONT_SIZE_CLASS: Record<FontSizeKey, string> = {
  sm: "text-[0.98rem] leading-[1.7]",
  md: "text-[1.1rem] leading-[1.75]",
  lg: "text-[1.25rem] leading-[1.8]",
};

const MEDAL_DISPLAY: Record<Exclude<MedalTier, null>, { label: string; badgeClass: string }> = {
  gold: {
    label: "Gold · 100%",
    badgeClass: "border-[#b07d1a] bg-[#fbf3dc] text-[#5c3e00]",
  },
  silver: {
    label: "Silver · 80%+",
    badgeClass: "border-[#6f7680] bg-[#eef0f3] text-[#23272e]",
  },
  bronze: {
    label: "Bronze · 70%+",
    badgeClass: "border-[#9c5a2b] bg-[#f8ebe0] text-[#5a2f11]",
  },
};

const SERVER_SNAPSHOT = { profile: null, progress: {}, savedWords: {} };

export interface LessonPlayerProps {
  lesson: Lesson;
}

export function LessonPlayer({ lesson }: LessonPlayerProps) {
  const [sceneIdx, setSceneIdx] = useState(0);
  const [showSubtitles, setShowSubtitles] = useState(true);
  const [showTranscript, setShowTranscript] = useState(false);
  const [showPracticePanel, setShowPracticePanel] = useState(false);
  const [fontSize, setFontSize] = useState<FontSizeKey>("md");

  // Inline Learn scene checkpoints (formative checks)
  const [checkpointAnswers, setCheckpointAnswers] = useState<Record<string, QuizAnswer>>({});

  // 10-question Practice Test answers (strict Q01 -> Q10 order)
  const [practiceAnswers, setPracticeAnswers] = useState<Record<string, QuizAnswer>>({});
  const [retryOnlyIds, setRetryOnlyIds] = useState<string[] | null>(null);
  const [attemptRound, setAttemptRound] = useState(0);

  const [activeVocab, setActiveVocab] = useState<VocabItem | null>(null);

  const learner = useSyncExternalStore(
    subscribeLearnerState,
    readLearnerState,
    () => SERVER_SNAPSHOT,
  );
  const isSignedIn = Boolean(learner.profile);
  const savedIds = new Set(Object.keys(learner.savedWords));
  const storedProgress = learner.progress[lesson.passage_code];

  const scenes = lesson.scenes;
  const currentScene = scenes[sceneIdx] ?? scenes[0];
  const [practiceQuestions, setPracticeQuestions] = useState(
  lesson.practice_questions ?? [],
);

useEffect(() => {
  let cancelled = false;
  setPracticeQuestions(lesson.practice_questions ?? []);

  fetch("/api/sheet", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      action: "getPracticeQuestionsLive",
      payload: { passageCode: lesson.passage_code },
    }),
    cache: "no-store",
  })
    .then((res) => res.json())
    .then((json) => {
      if (cancelled) return;
      const inner = json?.mode === "sheet" && json?.data ? json.data : json;
      const liveRows = inner?.data?.questions;
      const isValid = (q: any) =>
        ((q.type === "mcq" || q.type === "true_false") && Array.isArray(q.options) && typeof q.correct_index === "number") ||
        (q.type === "gap_fill" && Boolean(q.correct_answer)) ||
        (q.type === "ordering" && Array.isArray(q.options) && Array.isArray(q.correct_order)) ||
        q.type === "comprehension";

      if (Array.isArray(liveRows) && liveRows.length > 0 && liveRows.every(isValid)) {
         setPracticeQuestions(liveRows);
      }
    })
    .catch((err) => {
      console.warn("Live practice sync skipped, using static JSON:", err);
    });

  return () => {
    cancelled = true;
  };
}, [lesson.passage_code, lesson.practice_questions]);

  const passageContext = useMemo(
    () => scenes.map((s) => `Scene ${s.index} (${s.title}): ${s.text}`).join("\n\n"),
    [scenes],
  );

  useEffect(() => {
    if (!isSignedIn) return;
    recordLessonProgress(lesson.passage_code, "reading");
  }, [isSignedIn, lesson.passage_code]);
  const passageCode = lesson.passage_code?.toUpperCase() || "";
  const hasInteractiveSlide = INTERACTIVE_LESSONS.has(passageCode);

  useEffect(() => {
    if (!isSignedIn) return;
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      if (
        event.data?.type === "CALLR_LESSON_COMPLETED" &&
        String(event.data?.passageCode || "").toUpperCase() === passageCode
      ) {
        if (REVIEW_LESSONS.has(passageCode)) {
          // Save the review score and keep the clip on screen.
          const { score, maxScore } = event.data;
          if (typeof score === "number" && typeof maxScore === "number" && maxScore > 0) {
            recordReviewResult(lesson.passage_code, score, maxScore);
          }
          return;
        }
        recordCheckpointsCompleted(lesson.passage_code);
        setShowPracticePanel(true); // Tự động mở bài kiểm tra cho các bài chưa có review
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [isSignedIn, lesson.passage_code, passageCode]);


  const checkpointsForScene = currentScene
    ? lesson.questions.filter((q) => q.kind === "checkpoint" && q.after_scene === currentScene.index)
    : [];
  const hookQuestions = lesson.questions.filter((q) => q.kind !== "checkpoint");

  const checkpointsAnsweredCount = Object.keys(checkpointAnswers).length;
  const totalCheckpoints = lesson.questions.length;
  const practiceUnlocked =
    Boolean(storedProgress?.checkpoints_completed) ||
    totalCheckpoints === 0 ||
    checkpointsAnsweredCount >= totalCheckpoints;

  const practiceAnsweredCount = Object.keys(practiceAnswers).length;
  const allPracticeAnswered =
    practiceQuestions.length > 0 && practiceAnsweredCount >= practiceQuestions.length;
  const practiceResult = scoreQuiz(practiceQuestions, practiceAnswers);

  // Persisted missed questions from a previous session (before a new run starts)
  const persistedMissedIds = useMemo(
    () => new Set(storedProgress?.missed_question_ids ?? []),
    [storedProgress?.missed_question_ids],
  );

  const handleCheckpointAnswer = (questionId: string, answer: QuizAnswer) => {
    const next = { ...checkpointAnswers, [questionId]: answer };
    setCheckpointAnswers(next);
    if (totalCheckpoints > 0 && Object.keys(next).length >= totalCheckpoints) {
      recordCheckpointsCompleted(lesson.passage_code);
    }
  };

  const handlePracticeAnswer = (questionId: string, answer: QuizAnswer) => {
    const next = { ...practiceAnswers, [questionId]: answer };
    setPracticeAnswers(next);

    if (practiceQuestions.length > 0 && Object.keys(next).length >= practiceQuestions.length) {
      const result = scoreQuiz(practiceQuestions, next);
      recordPracticeAttempt(lesson.passage_code, {
        percentage: result.percentage,
        medal: result.medal,
        missedIds: result.missedIds,
      });
    }
  };

  const startRetryMissed = () => {
    const targetIds =
      practiceResult.missedIds.length > 0
        ? practiceResult.missedIds
        : (storedProgress?.missed_question_ids ?? []);
    if (targetIds.length === 0) return;

    setPracticeAnswers((prev) => {
      const next = { ...prev };
      for (const id of targetIds) {
        delete next[id];
      }
      return next;
    });
    setRetryOnlyIds(targetIds);
    setAttemptRound((r) => r + 1);
  };

  const retakeFullPractice = () => {
    setPracticeAnswers({});
    setRetryOnlyIds(null);
    setAttemptRound((r) => r + 1);
  };

  const handleSaveWord = (item: VocabItem) => {
    saveLearnerWord({
      concept_id: item.concept_id,
      passage_code: lesson.passage_code,
      headword: item.headword,
      part_of_speech: item.part_of_speech,
      definition_en: item.definition_en,
      definition_vi: item.definition_vi,
      example_en: item.example_en,
      box: 1,
      next_review_at: new Date().toISOString(),
    });
  };

  const visiblePracticeQuestions = retryOnlyIds
    ? practiceQuestions.filter((q) => retryOnlyIds.includes(q.id))
    : practiceQuestions;

  const canPrev = sceneIdx > 0;
  const canNext = sceneIdx < scenes.length - 1;
  const isLastScene = sceneIdx === scenes.length - 1;
  
  const rawProfile = learner.profile as Record<string, unknown> | null;
  const learnerId = String(
    rawProfile?.learnerId ??
      rawProfile?.learner_id ??
      rawProfile?.userid ??
      rawProfile?.username ??
      (typeof window !== "undefined" ? window.localStorage.getItem("callr_learner_id") : "") ??
      "",
  ).trim();

  if (!isSignedIn) {
    return (
      <section
        aria-label="Sign in required"
        className="mt-8 rounded-lg border border-rule-strong bg-panel p-8 text-center"
      >
        <p className="label">Account required</p>
        <h2 className="mt-2 font-display text-3xl">Sign in to start this lesson</h2>
        <p className="mx-auto mt-3 max-w-[54ch] text-sm text-muted">
          Only logged-in accounts can study lessons, complete checkpoints, take the practice test,
          and earn medals and accomplishments.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <Link
            href={`/login?next=${encodeURIComponent(`/read/${lesson.slug}`)}`}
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
      </section>
    );
  }

  if (hasInteractiveSlide && !showPracticePanel) {
    const iframeSrc = `/lessons/${passageCode.toLowerCase()}.html?passage=${passageCode}&learnerId=${encodeURIComponent(learnerId || "guest")}`;

    return (
      <div className="mt-3 w-full">
        <div className="h-[calc(100dvh-150px)] min-h-[600px] w-full overflow-hidden rounded-2xl border border-white/10 bg-[#080c18] shadow-2xl">
          <iframe
            src={iframeSrc}
            title={lesson.title}
            className="h-full w-full border-0"
            allow="autoplay"
          />
        </div>

        {!REVIEW_LESSONS.has(passageCode) && practiceUnlocked && practiceQuestions.length > 0 ? (
          <div className="mt-3 flex justify-end">
            <button
              type="button"
              onClick={() => setShowPracticePanel(true)}
              className="rounded-full bg-accent px-5 py-2 text-sm font-medium text-on-accent hover:opacity-90"
            >
              Skip to Revision Test ({practiceQuestions.length} Questions) →
            </button>
          </div>
        ) : null}
      </div>
    );
  }

  return (
    <div className="mt-8">
      {/* Player toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-y hairline py-3">
        <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Lesson sections">
          {scenes.map((sc, i) => {
            const active = i === sceneIdx && !showTranscript && !showPracticePanel;
            return (
              <button
                key={sc.index}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setShowTranscript(false);
                  setShowPracticePanel(false);
                  setSceneIdx(i);
                }}
                className={[
                  "label rounded-full border px-3 py-1 transition-colors",
                  active
                    ? "border-ink bg-ink text-bg"
                    : "border-rule-strong bg-panel text-ink hover:border-ink",
                ].join(" ")}
              >
                Scene {sc.index}
              </button>
            );
          })}

          {practiceQuestions.length > 0 ? (
            <button
              type="button"
              role="tab"
              aria-selected={showPracticePanel}
              disabled={!practiceUnlocked}
              title={
                practiceUnlocked
                  ? "Open 10-question Practice Test"
                  : `Answer all ${totalCheckpoints} scene checkpoints (${checkpointsAnsweredCount}/${totalCheckpoints}) to unlock Practice`
              }
              onClick={() => {
                if (!practiceUnlocked) return;
                setShowTranscript(false);
                setShowPracticePanel(true);
              }}
              className={[
                "label rounded-full border px-3 py-1 transition-colors",
                !practiceUnlocked
                  ? "cursor-not-allowed border-rule-strong bg-panel text-muted opacity-60"
                  : showPracticePanel
                    ? "border-accent bg-accent text-on-accent"
                    : "border-rule-strong bg-panel text-ink hover:border-ink",
              ].join(" ")}
            >
              {practiceUnlocked
                ? `Practice (${practiceAnsweredCount}/${practiceQuestions.length})`
                : `Locked · Practice (${checkpointsAnsweredCount}/${totalCheckpoints} checks)`}
            </button>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowSubtitles((v) => !v)}
            aria-pressed={showSubtitles}
            className="label rounded-full border border-rule-strong bg-panel px-3 py-1 text-ink hover:border-ink"
          >
            Subtitles: {showSubtitles ? "On" : "Off"}
          </button>

          <div
            className="inline-flex items-center rounded-full border border-rule-strong bg-panel p-0.5"
            role="group"
            aria-label="Subtitle font size"
          >
            {(["sm", "md", "lg"] as const).map((sz, i) => (
              <button
                key={sz}
                type="button"
                onClick={() => setFontSize(sz)}
                aria-pressed={fontSize === sz}
                aria-label={
                  sz === "sm" ? "A− Small text" : sz === "md" ? "A Medium text" : "A+ Large text"
                }
                className={[
                  "rounded-full px-2.5 py-1 font-mono text-xs transition-colors",
                  fontSize === sz ? "bg-ink text-bg" : "text-muted hover:text-ink",
                ].join(" ")}
              >
                {i === 0 ? "A−" : i === 1 ? "A" : "A+"}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => {
              setShowPracticePanel(false);
              setShowTranscript((v) => !v);
            }}
            aria-pressed={showTranscript}
            className="label rounded-full border border-rule-strong bg-panel px-3 py-1 text-ink hover:border-ink"
          >
            {showTranscript ? "Scene view" : "Full transcript"}
          </button>
        </div>
      </div>

      {/* Main content area */}
      {showPracticePanel && practiceUnlocked ? (
        <div className="mt-6 space-y-5">
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <div>
              <p className="label">
                Practice Test · 10 Questions · 20 Points (Bronze {MEDAL_THRESHOLDS.bronze}% · Silver{" "}
                {MEDAL_THRESHOLDS.silver}% · Gold {MEDAL_THRESHOLDS.gold}%)
              </p>
              <h2 className="mt-1 text-3xl">
                {retryOnlyIds
                  ? `Repeated Practice (${retryOnlyIds.length} marked ${
                      retryOnlyIds.length === 1 ? "question" : "questions"
                    })`
                  : "Test vocabulary & passage mastery"}
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {retryOnlyIds ? (
                <button
                  type="button"
                  onClick={() => setRetryOnlyIds(null)}
                  className="label underline underline-offset-4 hover:text-ink"
                >
                  Show all 10 questions
                </button>
              ) : null}
              {practiceAnsweredCount > 0 ? (
                <button
                  type="button"
                  onClick={retakeFullPractice}
                  className="label hover:text-ink"
                >
                  Retake full test
                </button>
              ) : null}
            </div>
          </div>

          {/* Persisted repeated-practice banner on return visits before starting a fresh run */}
          {practiceAnsweredCount === 0 && persistedMissedIds.size > 0 ? (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-accent bg-panel px-5 py-4">
              <div>
                <p className="label text-accent-ink">Marked for repeated practice</p>
                <p className="mt-0.5 text-sm text-ink">
                  You have {persistedMissedIds.size} flagged{" "}
                  {persistedMissedIds.size === 1 ? "question" : "questions"} from your last attempt
                  {storedProgress?.medal
                    ? ` (best grade: ${MEDAL_DISPLAY[storedProgress.medal].label})`
                    : ""}
                  .
                </p>
              </div>
              <button
                type="button"
                onClick={() => setRetryOnlyIds(Array.from(persistedMissedIds))}
                className="rounded-full border border-accent bg-bg px-4 py-1.5 text-xs font-medium text-accent-ink hover:bg-panel"
              >
                Focus on {persistedMissedIds.size} marked →
              </button>
            </div>
          ) : null}

          {/* Practice Test score + Gold/Silver/Bronze medal summary */}
          {allPracticeAnswered ? (
            <div
              role="status"
              className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-ink bg-panel p-5"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="label">
                    {practiceResult.percentage >= MEDAL_THRESHOLDS.bronze
                      ? "Lesson completed"
                      : "Below Bronze pass mark (70%)"}
                  </p>
                  {practiceResult.medal ? (
                    <span
                      className={`rounded-full border px-2.5 py-0.5 font-mono text-xs font-medium uppercase tracking-wider ${
                        MEDAL_DISPLAY[practiceResult.medal].badgeClass
                      }`}
                    >
                      {MEDAL_DISPLAY[practiceResult.medal].label}
                    </span>
                  ) : null}
                </div>
                <p className="font-display text-3xl">
                  Score: {practiceResult.earnedPoints} / {practiceResult.maxPoints} pts (
                  {practiceResult.percentage}%)
                </p>
                <p className="text-sm text-muted">
                  {practiceResult.missedIds.length === 0
                    ? "Every question mastered — Gold accomplishment earned."
                    : practiceResult.percentage >= MEDAL_THRESHOLDS.bronze
                      ? `${practiceResult.missedIds.length} ${
                          practiceResult.missedIds.length === 1 ? "question is" : "questions are"
                        } marked for repeated practice to climb to a higher medal.`
                      : `Reach at least ${MEDAL_THRESHOLDS.bronze}% (14/20 pts) to earn Bronze and complete this lesson.`}
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                {practiceResult.missedIds.length > 0 ? (
                  <button
                    type="button"
                    onClick={startRetryMissed}
                    className="rounded-full bg-accent px-4 py-2 text-sm font-medium text-on-accent hover:opacity-90"
                  >
                    Retry missed ({practiceResult.missedIds.length}) →
                  </button>
                ) : null}
                <Link
                  href="/review"
                  className="label rounded-full border border-rule-strong bg-bg px-4 py-2 text-ink hover:border-ink"
                >
                  Review flashcards →
                </Link>
                <Link
                  href="/"
                  className={[
                    "rounded-full px-4 py-2 text-sm font-medium",
                    practiceResult.missedIds.length === 0
                      ? "bg-accent text-on-accent hover:opacity-90"
                      : "border border-rule-strong bg-bg text-ink hover:border-ink",
                  ].join(" ")}
                >
                  Back to library
                </Link>
              </div>
            </div>
          ) : null}

          <div className="space-y-5">
            {visiblePracticeQuestions.map((q) => {
              const originalIndex = practiceQuestions.findIndex((item) => item.id === q.id);
              return (
                <QuestionCard
                  key={`${q.id}-${attemptRound}`}
                  question={q}
                  label={`Task ${String(originalIndex + 1).padStart(2, "0")}`}
                  submittedAnswer={practiceAnswers[q.id]}
                  markedForPractice={
                    practiceAnswers[q.id] === undefined && persistedMissedIds.has(q.id)
                  }
                  passageContext={passageContext}
                  onSubmit={(ans) => handlePracticeAnswer(q.id, ans)}
                />
              );
            })}
          </div>
        </div>
      ) : showTranscript ? (
        <article
          aria-label="Full lesson transcript"
          className={`mx-auto mt-8 max-w-[68ch] space-y-8 ${FONT_SIZE_CLASS[fontSize]}`}
        >
          {scenes.map((sc) => (
            <section key={sc.index} className="space-y-3">
              <p className="label">Scene {sc.index}</p>
              <h2 className="text-3xl">{sc.title}</h2>
              {sc.text.split(/\n\n+/).map((para, pIdx) => (
                <p key={pIdx}>
                  <VocabText
                    text={para}
                    vocab={lesson.vocab}
                    savedIds={savedIds}
                    onSelect={setActiveVocab}
                  />
                </p>
              ))}
            </section>
          ))}
          <div className="border-t hairline pt-6">
            {practiceUnlocked ? (
              <button
                type="button"
                onClick={() => {
                  setShowTranscript(false);
                  setShowPracticePanel(true);
                }}
                className="rounded-full bg-accent px-5 py-2.5 text-sm font-medium text-on-accent hover:opacity-90"
              >
                Open Practice Test ({practiceAnsweredCount}/{practiceQuestions.length}) →
              </button>
            ) : (
              <p className="label">
                Complete all {totalCheckpoints} inline scene checkpoints ({checkpointsAnsweredCount}
                /{totalCheckpoints} answered) in Scene view to unlock the Practice Test.
              </p>
            )}
          </div>
        </article>
      ) : currentScene ? (
        <div className="mt-6 space-y-5">
          <SceneVisual
            passageCode={lesson.passage_code}
            scene={currentScene}
            totalScenes={scenes.length}
            accentColor={lesson.cover_style.color}
          />

          {lesson.audio_url ? (
            <div className="rounded-lg border hairline bg-panel px-4 py-3">
              <p className="label mb-1.5">Audio narration</p>
              <audio controls src={lesson.audio_url} className="w-full" />
            </div>
          ) : null}

          {/* Subtitle panel with interactive vocab highlights */}
          {showSubtitles ? (
            <section
              aria-label={`Subtitles for Scene ${currentScene.index}`}
              className="rounded-lg border border-rule-strong bg-panel px-6 py-5 sm:px-8 sm:py-6"
            >
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <p className="label">Subtitle · Scene {currentScene.index}</p>
                <p className="label">Tap underlined words for meaning</p>
              </div>
              <div className={`mx-auto max-w-[68ch] space-y-4 ${FONT_SIZE_CLASS[fontSize]}`}>
                {currentScene.text.split(/\n\n+/).map((para, pIdx) => (
                  <p key={pIdx}>
                    <VocabText
                      text={para}
                      vocab={lesson.vocab}
                      savedIds={savedIds}
                      onSelect={setActiveVocab}
                    />
                  </p>
                ))}
              </div>
            </section>
          ) : (
            <p className="label py-3 text-center">
              Subtitles hidden — toggle &ldquo;Subtitles: Off&rdquo; above to show the text.
            </p>
          )}

          {/* Inline comprehension checkpoint(s) tied to this scene */}
          {checkpointsForScene.map((q) => (
            <QuestionCard
              key={q.id}
              question={q}
              label={`Scene ${currentScene.index} Comprehension Check`}
              submittedAnswer={checkpointAnswers[q.id]}
              onSubmit={(ans) => handleCheckpointAnswer(q.id, ans)}
            />
          ))}

          {/* Hook / final review checkpoint on the last scene */}
          {isLastScene &&
            hookQuestions.map((q) => (
              <QuestionCard
                key={q.id}
                question={q}
                label="Final Scene · Hook Check"
                submittedAnswer={checkpointAnswers[q.id]}
                onSubmit={(ans) => handleCheckpointAnswer(q.id, ans)}
              />
            ))}

          {/* Practice Test unlock banner once all inline scene checkpoints are answered */}
          {practiceUnlocked && practiceQuestions.length > 0 && isLastScene ? (
            <div
              role="status"
              className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-ink bg-panel p-5"
            >
              <div>
                <p className="label">All scene checkpoints complete</p>
                <p className="mt-1 font-display text-2xl">
                  Practice Test unlocked ({practiceQuestions.length} questions · Bronze / Silver /
                  Gold)
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowPracticePanel(true)}
                className="rounded-full bg-accent px-5 py-2.5 text-sm font-medium text-on-accent hover:opacity-90"
              >
                Start Practice Test →
              </button>
            </div>
          ) : null}

          {/* Scene navigation */}
          <div className="flex items-center justify-between gap-4 border-t hairline pt-5">
            <button
              type="button"
              disabled={!canPrev}
              onClick={() => setSceneIdx((i) => Math.max(0, i - 1))}
              className="label rounded-full border border-rule-strong bg-panel px-4 py-2 text-ink transition-colors hover:border-ink disabled:cursor-not-allowed disabled:opacity-40"
            >
              ← Previous scene
            </button>

            <span className="label">
              Scene {sceneIdx + 1} / {scenes.length} · Checks {checkpointsAnsweredCount}/
              {totalCheckpoints}
            </span>

            {canNext ? (
              <button
                type="button"
                onClick={() => setSceneIdx((i) => Math.min(scenes.length - 1, i + 1))}
                className="inline-flex items-center gap-1.5 rounded-full bg-accent px-5 py-2 text-sm font-medium text-on-accent transition-opacity hover:opacity-90"
              >
                Next scene →
              </button>
            ) : (
              <button
                type="button"
                disabled={!practiceUnlocked}
                onClick={() => {
                  if (practiceUnlocked) setShowPracticePanel(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-full bg-accent px-5 py-2 text-sm font-medium text-on-accent transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
              >
                {practiceUnlocked
                  ? `Start Practice Test (${practiceAnsweredCount}/${practiceQuestions.length}) →`
                  : `Answer checks (${checkpointsAnsweredCount}/${totalCheckpoints}) to unlock Practice`}
              </button>
            )}
          </div>
        </div>
      ) : null}

      {/* Key concepts strip (from Understand tab) */}
      {lesson.vocab.length > 0 ? (
        <section aria-labelledby="concepts-heading" className="mt-10 border-t hairline pt-6">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 id="concepts-heading" className="text-2xl">
              Concepts worth noticing
            </h2>
            <Link href="/review" className="label hover:text-ink">
              Flashcards ({savedIds.size} saved) →
            </Link>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            {lesson.vocab.map((item) => {
              const saved = savedIds.has(item.concept_id);
              return (
                <button
                  key={item.concept_id}
                  type="button"
                  onClick={() => setActiveVocab(item)}
                  className={[
                    "rounded-full border px-3.5 py-1.5 text-sm transition-colors",
                    saved
                      ? "border-accent bg-panel text-accent-ink"
                      : "border-rule-strong bg-panel text-ink hover:border-ink",
                  ].join(" ")}
                >
                  {saved ? "✓ " : ""}
                  {item.headword}
                </button>
              );
            })}
          </div>
        </section>
      ) : null}

      <VocabPopover
        key={activeVocab?.concept_id ?? "none"}
        item={activeVocab}
        isSaved={activeVocab ? savedIds.has(activeVocab.concept_id) : false}
        onSave={handleSaveWord}
        onRemove={removeLearnerWord}
        onClose={() => setActiveVocab(null)}
      />
    </div>
  );
}
