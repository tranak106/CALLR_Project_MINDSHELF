"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import type { Lesson, VocabItem } from "@/lib/types";
import {
  readLearnerState,
  recordLessonProgress,
  removeLearnerWord,
  saveLearnerWord,
  subscribeLearnerState,
} from "@/lib/learner-store";
import { scoreQuiz, type QuizAnswer } from "@/lib/quiz";
import { SceneVisual } from "./SceneVisual";
import { QuestionCard } from "./QuestionCard";
import { VocabText } from "./VocabText";
import { VocabPopover } from "./VocabPopover";

type FontSizeKey = "sm" | "md" | "lg";

const FONT_SIZE_CLASS: Record<FontSizeKey, string> = {
  sm: "text-[0.98rem] leading-[1.7]",
  md: "text-[1.1rem] leading-[1.75]",
  lg: "text-[1.25rem] leading-[1.8]",
};

const SERVER_SNAPSHOT = { profile: null, progress: {}, savedWords: {} };

export interface LessonPlayerProps {
  lesson: Lesson;
}

export function LessonPlayer({ lesson }: LessonPlayerProps) {
  const [sceneIdx, setSceneIdx] = useState(0);
  const [showSubtitles, setShowSubtitles] = useState(true);
  const [showTranscript, setShowTranscript] = useState(false);
  const [showQuizPanel, setShowQuizPanel] = useState(false);
  const [fontSize, setFontSize] = useState<FontSizeKey>("md");
  const [answers, setAnswers] = useState<Record<string, QuizAnswer>>({});
  const [activeVocab, setActiveVocab] = useState<VocabItem | null>(null);

  const learner = useSyncExternalStore(
    subscribeLearnerState,
    readLearnerState,
    () => SERVER_SNAPSHOT,
  );
  const savedIds = new Set(Object.keys(learner.savedWords));

  const scenes = lesson.scenes;
  const currentScene = scenes[sceneIdx] ?? scenes[0];

  useEffect(() => {
    recordLessonProgress(lesson.passage_code, "reading");
  }, [lesson.passage_code]);

  const checkpointsForScene = currentScene
    ? lesson.questions.filter((q) => q.kind === "checkpoint" && q.after_scene === currentScene.index)
    : [];
  const hookQuestions = lesson.questions.filter((q) => q.kind !== "checkpoint");

  const answeredCount = Object.keys(answers).length;
  const allAnswered = lesson.questions.length > 0 && answeredCount >= lesson.questions.length;
  const quizResult = scoreQuiz(lesson.questions, answers);

  const handleAnswer = (questionId: string, answer: QuizAnswer) => {
    const next = { ...answers, [questionId]: answer };
    setAnswers(next);
    if (lesson.questions.length > 0 && Object.keys(next).length >= lesson.questions.length) {
      const score = scoreQuiz(lesson.questions, next);
      recordLessonProgress(lesson.passage_code, "done", score.percentage);
    }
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

  const resetQuiz = () => setAnswers({});

  const canPrev = sceneIdx > 0;
  const canNext = sceneIdx < scenes.length - 1;
  const isLastScene = sceneIdx === scenes.length - 1;

  return (
    <div className="mt-8">
      {/* Player toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-y hairline py-3">
        <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Lesson sections">
          {scenes.map((sc, i) => {
            const active = i === sceneIdx && !showTranscript && !showQuizPanel;
            return (
              <button
                key={sc.index}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setShowTranscript(false);
                  setShowQuizPanel(false);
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
          <button
            type="button"
            role="tab"
            aria-selected={showQuizPanel}
            onClick={() => {
              setShowTranscript(false);
              setShowQuizPanel(true);
            }}
            className={[
              "label rounded-full border px-3 py-1 transition-colors",
              showQuizPanel
                ? "border-accent bg-accent text-on-accent"
                : "border-rule-strong bg-panel text-ink hover:border-ink",
            ].join(" ")}
          >
            Quiz ({answeredCount}/{lesson.questions.length})
          </button>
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
                aria-label={sz === "sm" ? "A− Small text" : sz === "md" ? "A Medium text" : "A+ Large text"}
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
              setShowQuizPanel(false);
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
      {showQuizPanel ? (
        <div className="mt-6 space-y-5">
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <div>
              <p className="label">Comprehension Quiz</p>
              <h2 className="mt-1 text-3xl">Check your understanding</h2>
            </div>
            {answeredCount > 0 ? (
              <button type="button" onClick={resetQuiz} className="label hover:text-ink">
                Retake quiz
              </button>
            ) : null}
          </div>

          {allAnswered ? (
            <div
              role="status"
              className="rounded-lg border border-ink bg-panel p-5 flex flex-wrap items-center justify-between gap-4"
            >
              <div>
                <p className="label">Lesson completed</p>
                <p className="mt-1 font-display text-3xl">
                  Score: {quizResult.correct} / {quizResult.total} ({quizResult.percentage}%)
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Link
                  href="/review"
                  className="label rounded-full border border-rule-strong bg-bg px-4 py-2 text-ink hover:border-ink"
                >
                  Review flashcards →
                </Link>
                <Link
                  href="/"
                  className="rounded-full bg-accent px-4 py-2 text-sm font-medium text-on-accent hover:opacity-90"
                >
                  Back to library
                </Link>
              </div>
            </div>
          ) : null}

          <div className="space-y-5">
            {lesson.questions.map((q, idx) => (
              <QuestionCard
                key={q.id}
                question={q}
                label={
                  q.kind === "hook"
                    ? "Hook Question"
                    : `Question ${idx + 1}${q.after_scene ? ` · Scene ${q.after_scene}` : ""}`
                }
                submittedAnswer={answers[q.id]}
                onSubmit={(ans) => handleAnswer(q.id, ans)}
              />
            ))}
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
            <button
              type="button"
              onClick={() => {
                setShowTranscript(false);
                setShowQuizPanel(true);
              }}
              className="rounded-full bg-accent px-5 py-2.5 text-sm font-medium text-on-accent hover:opacity-90"
            >
              Take the quiz ({answeredCount}/{lesson.questions.length}) →
            </button>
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

          {/* Inline checkpoint(s) tied to this scene */}
          {checkpointsForScene.map((q) => (
            <QuestionCard
              key={q.id}
              question={q}
              label={`Checkpoint after Scene ${currentScene.index}`}
              submittedAnswer={answers[q.id]}
              onSubmit={(ans) => handleAnswer(q.id, ans)}
            />
          ))}

          {/* Hook / final review question on the last scene */}
          {isLastScene &&
            hookQuestions.map((q) => (
              <QuestionCard
                key={q.id}
                question={q}
                label="Final Review · Hook Question"
                submittedAnswer={answers[q.id]}
                onSubmit={(ans) => handleAnswer(q.id, ans)}
              />
            ))}

          {/* Completion summary if all questions answered */}
          {allAnswered ? (
            <div
              role="status"
              className="rounded-lg border border-ink bg-panel p-5 flex flex-wrap items-center justify-between gap-4"
            >
              <div>
                <p className="label">Lesson completed</p>
                <p className="mt-1 font-display text-3xl">
                  Score: {quizResult.correct} / {quizResult.total} ({quizResult.percentage}%)
                </p>
              </div>
              <Link
                href="/"
                className="rounded-full bg-accent px-5 py-2 text-sm font-medium text-on-accent hover:opacity-90"
              >
                Back to library →
              </Link>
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
              {sceneIdx + 1} / {scenes.length}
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
                onClick={() => setShowQuizPanel(true)}
                className="inline-flex items-center gap-1.5 rounded-full bg-accent px-5 py-2 text-sm font-medium text-on-accent transition-opacity hover:opacity-90"
              >
                Take the quiz ({answeredCount}/{lesson.questions.length}) →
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
