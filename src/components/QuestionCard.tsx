"use client";

import { useState } from "react";
import type { ComprehensionGrade, Question } from "@/lib/types";
import {
  getQuestionEarnedPoints,
  getQuestionMaxPoints,
  isComprehensionGrade,
  isQuestionCorrect,
  type QuizAnswer,
} from "@/lib/quiz";

interface QuestionCardProps {
  question: Question;
  label: string;
  submittedAnswer?: QuizAnswer;
  markedForPractice?: boolean;
  passageContext?: string;
  onSubmit: (answer: QuizAnswer) => void;
}

const LETTERS = ["A", "B", "C", "D", "E", "F"];

const TYPE_BADGE: Record<Question["type"], string> = {
  mcq: "MCQ",
  true_false: "True / False",
  gap_fill: "Gap-fill",
  ordering: "Reorder",
  comprehension: "Full-Sentence Comprehension",
};

export function QuestionCard({
  question,
  label,
  submittedAnswer,
  markedForPractice = false,
  passageContext = "",
  onSubmit,
}: QuestionCardProps) {
  const [selectedMcq, setSelectedMcq] = useState<number | null>(
    typeof submittedAnswer === "number" ? submittedAnswer : null,
  );
  const [ordered, setOrdered] = useState<string[]>(
    Array.isArray(submittedAnswer) ? submittedAnswer : [],
  );
  const [gapValue, setGapValue] = useState<string>(
    typeof submittedAnswer === "string" ? submittedAnswer : "",
  );
  const [sentenceValue, setSentenceValue] = useState<string>(
    isComprehensionGrade(submittedAnswer) ? submittedAnswer.answer : "",
  );
  const [grading, setGrading] = useState(false);
  const [gradeError, setGradeError] = useState<string | null>(null);

  const isSubmitted = submittedAnswer !== undefined;
  const correct = isSubmitted ? isQuestionCorrect(question, submittedAnswer) : false;
  const maxPts = getQuestionMaxPoints(question);
  const earnedPts = isSubmitted ? getQuestionEarnedPoints(question, submittedAnswer) : 0;
  const showNeedsPractice = markedForPractice || (isSubmitted && !correct);

  const headerBar = (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <p className="label">
        {label}
        {question.category ? ` · ${question.category}` : ""} · {TYPE_BADGE[question.type]}
      </p>
      <div className="flex items-center gap-2">
        {maxPts > 1 ? (
          <span className="label rounded-full border hairline bg-bg px-2.5 py-0.5">
            {isSubmitted ? `${earnedPts} / ${maxPts} pts` : `${maxPts} pts`}
          </span>
        ) : null}
        {showNeedsPractice ? (
          <span className="rounded-full border border-accent bg-bg px-2.5 py-0.5 font-mono text-[0.68rem] font-medium uppercase tracking-wider text-accent-ink">
            Needs Practice
          </span>
        ) : null}
      </div>
    </div>
  );

  // 1. Reorder / Ordering question
  if (question.type === "ordering") {
    const remaining = question.options.filter((opt) => !ordered.includes(opt));
    const ready = ordered.length === question.options.length;
    const gridCols =
      question.options.length <= 3 ? "sm:grid-cols-3" : "sm:grid-cols-2 lg:grid-cols-4";

    const addBlock = (word: string) => {
      if (isSubmitted) return;
      setOrdered((prev) => (prev.includes(word) ? prev : [...prev, word]));
    };

    const removeBlock = (word: string) => {
      if (isSubmitted) return;
      setOrdered((prev) => prev.filter((w) => w !== word));
    };

    const moveBlock = (index: number, delta: -1 | 1) => {
      if (isSubmitted) return;
      const target = index + delta;
      if (target < 0 || target >= ordered.length) return;
      setOrdered((prev) => {
        const next = [...prev];
        [next[index], next[target]] = [next[target], next[index]];
        return next;
      });
    };

    return (
      <section
        aria-label={label}
        className="rounded-lg border border-rule-strong bg-panel p-5 sm:p-6"
      >
        {headerBar}
        <h3 className="mt-1.5 font-display text-2xl leading-snug">{question.prompt}</h3>
        <p className="mt-1 text-sm text-muted">
          Click each block in order from first to last, or use the arrows to rearrange.
        </p>

        <div className="mt-4">
          <p className="label mb-2">Your order</p>
          <ol className={`grid grid-cols-1 gap-2.5 ${gridCols}`}>
            {question.options.map((_, slotIdx) => {
              const word = ordered[slotIdx];
              const slotCorrect =
                isSubmitted &&
                word &&
                question.correct_order?.[slotIdx]?.toLowerCase() === word.toLowerCase();

              return (
                <li
                  key={slotIdx}
                  className={[
                    "flex min-h-[60px] flex-col items-center justify-center rounded-md border px-3 py-2 text-center text-sm",
                    !word
                      ? "border-dashed border-rule-strong text-muted"
                      : isSubmitted
                        ? slotCorrect
                          ? "border-ink bg-bg font-medium text-ink"
                          : "border-accent bg-bg font-medium text-accent-ink"
                        : "border-ink bg-bg font-medium text-ink",
                  ].join(" ")}
                >
                  <span className="font-mono text-[0.65rem] text-muted">{slotIdx + 1}</span>
                  {word ? (
                    <div className="mt-0.5 flex items-center gap-1.5">
                      {!isSubmitted ? (
                        <button
                          type="button"
                          onClick={() => moveBlock(slotIdx, -1)}
                          disabled={slotIdx === 0}
                          aria-label={`Move ${word} left`}
                          className="font-mono text-xs text-muted hover:text-ink disabled:opacity-25"
                        >
                          ←
                        </button>
                      ) : null}
                      <button
                        type="button"
                        disabled={isSubmitted}
                        onClick={() => removeBlock(word)}
                        className="hover:underline disabled:no-underline"
                      >
                        {word}
                      </button>
                      {!isSubmitted ? (
                        <button
                          type="button"
                          onClick={() => moveBlock(slotIdx, 1)}
                          disabled={slotIdx === ordered.length - 1}
                          aria-label={`Move ${word} right`}
                          className="font-mono text-xs text-muted hover:text-ink disabled:opacity-25"
                        >
                          →
                        </button>
                      ) : null}
                    </div>
                  ) : (
                    <span className="text-xs text-muted">Empty</span>
                  )}
                </li>
              );
            })}
          </ol>
        </div>

        {!isSubmitted && remaining.length > 0 ? (
          <div className="mt-4">
            <p className="label mb-2">Available blocks</p>
            <div className="flex flex-wrap gap-2">
              {remaining.map((word) => (
                <button
                  key={word}
                  type="button"
                  onClick={() => addBlock(word)}
                  className="rounded-md border border-rule-strong bg-bg px-3.5 py-2 text-left text-sm font-medium text-ink transition-colors hover:border-ink"
                >
                  {word}
                </button>
              ))}
            </div>
          </div>
        ) : null}

        {!isSubmitted ? (
          <div className="mt-5 flex items-center gap-3">
            <button
              type="button"
              disabled={!ready}
              onClick={() => onSubmit(ordered)}
              className="rounded-full bg-accent px-5 py-2 text-sm font-medium text-on-accent transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Check order
            </button>
            {ordered.length > 0 ? (
              <button
                type="button"
                onClick={() => setOrdered([])}
                className="label rounded-full px-3 py-2 hover:text-ink"
              >
                Reset
              </button>
            ) : null}
          </div>
        ) : (
          <div
            role="status"
            className="mt-4 rounded-md border hairline bg-bg px-4 py-3 text-sm"
          >
            <p className={correct ? "font-medium text-ink" : "font-medium text-accent-ink"}>
              {correct ? "✓ Correct order!" : "✗ Not quite the right order."}
            </p>
            {!correct && question.correct_order ? (
              <p className="mt-1 text-ink">
                Correct sequence: <span className="font-medium">{question.correct_order.join(" → ")}</span>
              </p>
            ) : null}
            <p className="mt-1 text-muted">{question.explanation}</p>
          </div>
        )}
      </section>
    );
  }

  // 2. Gap-fill question
  if (question.type === "gap_fill") {
    const trimmedGap = gapValue.trim();
    return (
      <section
        aria-label={label}
        className="rounded-lg border border-rule-strong bg-panel p-5 sm:p-6"
      >
        {headerBar}
        <h3 className="mt-1.5 font-display text-2xl leading-snug">{question.prompt}</h3>

        <form
          className="mt-4 flex flex-wrap items-center gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            if (!isSubmitted && trimmedGap) onSubmit(trimmedGap);
          }}
        >
          <label htmlFor={`gap-${question.id}`} className="sr-only">
            Missing word or phrase for {label}
          </label>
          <input
            id={`gap-${question.id}`}
            type="text"
            value={isSubmitted && typeof submittedAnswer === "string" ? submittedAnswer : gapValue}
            disabled={isSubmitted}
            onChange={(e) => setGapValue(e.target.value)}
            placeholder="Type the missing word or phrase…"
            autoComplete="off"
            className="min-w-[240px] flex-1 rounded-md border border-rule-strong bg-bg px-3.5 py-2.5 text-sm text-ink placeholder:text-muted focus:border-ink focus:outline-none disabled:opacity-80"
          />
          {!isSubmitted ? (
            <button
              type="submit"
              disabled={!trimmedGap}
              className="rounded-full bg-accent px-5 py-2.5 text-sm font-medium text-on-accent transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Check answer
            </button>
          ) : null}
        </form>

        {isSubmitted ? (
          <div
            role="status"
            className="mt-4 rounded-md border hairline bg-bg px-4 py-3 text-sm"
          >
            <p className={correct ? "font-medium text-ink" : "font-medium text-accent-ink"}>
              {correct
                ? "✓ Correct!"
                : `✗ Expected "${question.correct_answer ?? ""}".`}
            </p>
            <p className="mt-1 text-muted">{question.explanation}</p>
          </div>
        ) : null}
      </section>
    );
  }

  // 3. Full-sentence Comprehension question (graded via Gemini /api/grade)
  if (question.type === "comprehension") {
    const grade: ComprehensionGrade | null = isComprehensionGrade(submittedAnswer)
      ? submittedAnswer
      : null;
    const trimmedSentence = sentenceValue.trim();

    const submitForGrading = async () => {
      if (isSubmitted || grading || !trimmedSentence) return;
      setGrading(true);
      setGradeError(null);
      try {
        let res = await fetch("/api/grade", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            questionId: question.id,
            prompt: question.prompt,
            rubric: question.rubric ?? "",
            explanation: question.explanation,
            studentAnswer: trimmedSentence,
            passageContext,
          }),
        });
        if (res.status === 403 || res.status === 405) {
          const qs = new URLSearchParams({
            questionId: question.id,
            prompt: question.prompt,
            rubric: question.rubric ?? "",
            explanation: question.explanation,
            studentAnswer: trimmedSentence,
          });
          res = await fetch(`/api/grade?${qs.toString()}`, { cache: "no-store" });
        }
        if (!res.ok) {
          throw new Error("Grading service unavailable. Please try again.");
        }
        const data = (await res.json()) as ComprehensionGrade;
        onSubmit(data);
      } catch (err) {
        setGradeError(err instanceof Error ? err.message : "Could not grade answer.");
      } finally {
        setGrading(false);
      }
    };

    return (
      <section
        aria-label={label}
        className="rounded-lg border border-rule-strong bg-panel p-5 sm:p-6"
      >
        {headerBar}
        <h3 className="mt-1.5 font-display text-2xl leading-snug">{question.prompt}</h3>
        <p className="mt-1 text-sm text-muted">
          Write your answer in a complete English sentence using vocabulary from the passage.
        </p>

        <div className="mt-4">
          <label htmlFor={`comp-${question.id}`} className="sr-only">
            Full-sentence answer for {label}
          </label>
          <textarea
            id={`comp-${question.id}`}
            rows={3}
            value={grade ? grade.answer : sentenceValue}
            disabled={isSubmitted || grading}
            onChange={(e) => setSentenceValue(e.target.value)}
            placeholder="Write a full sentence explaining your answer…"
            className="w-full rounded-md border border-rule-strong bg-bg px-3.5 py-2.5 text-sm leading-relaxed text-ink placeholder:text-muted focus:border-ink focus:outline-none disabled:opacity-85"
          />
        </div>

        {gradeError ? (
          <p role="alert" className="mt-2 text-sm text-accent-ink">
            {gradeError}
          </p>
        ) : null}

        {!isSubmitted ? (
          <div className="mt-4 flex items-center gap-3">
            <button
              type="button"
              disabled={!trimmedSentence || grading}
              onClick={submitForGrading}
              className="rounded-full bg-accent px-5 py-2 text-sm font-medium text-on-accent transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {grading ? "Grading sentence…" : "Submit sentence"}
            </button>
          </div>
        ) : grade ? (
          <div
            role="status"
            className="mt-4 space-y-2.5 rounded-md border hairline bg-bg px-4 py-3.5 text-sm"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className={correct ? "font-medium text-ink" : "font-medium text-accent-ink"}>
                {correct
                  ? `✓ Full marks (${grade.totalPoints} / 6 pts)`
                  : grade.factualAccuracy
                    ? `Partial credit (${grade.totalPoints} / 6 pts — marked for practice)`
                    : `✗ Needs revision (${grade.totalPoints} / 6 pts — marked for practice)`}
              </p>
              <div className="flex flex-wrap gap-1.5 font-mono text-xs">
                <span className="rounded-full border hairline bg-panel px-2.5 py-0.5 text-ink">
                  Understanding: {grade.understandingScore}/3
                </span>
                <span className="rounded-full border hairline bg-panel px-2.5 py-0.5 text-ink">
                  Wording: {grade.wordingScore}/3
                </span>
              </div>
            </div>
            <p className="text-ink">{grade.feedback}</p>
            {question.rubric ? (
              <details className="pt-1 text-xs text-muted">
                <summary className="cursor-pointer font-mono uppercase tracking-wider hover:text-ink">
                  View 6-point rubric target
                </summary>
                <p className="mt-1.5 leading-relaxed">{question.rubric}</p>
              </details>
            ) : null}
          </div>
        ) : null}
      </section>
    );
  }

  // 4. True / False question (clean 2-button toggle)
  if (question.type === "true_false") {
    return (
      <section
        aria-label={label}
        className="rounded-lg border border-rule-strong bg-panel p-5 sm:p-6"
      >
        {headerBar}
        <h3 className="mt-1.5 font-display text-2xl leading-snug">{question.prompt}</h3>

        <div
          className="mt-4 grid grid-cols-2 gap-3 sm:max-w-sm"
          role="radiogroup"
          aria-label={question.prompt}
        >
          {question.options.map((opt, idx) => {
            const picked = isSubmitted ? submittedAnswer === idx : selectedMcq === idx;
            const isRightOption = isSubmitted && idx === question.correct_index;
            const isWrongPick = isSubmitted && picked && idx !== question.correct_index;

            return (
              <button
                key={opt}
                type="button"
                role="radio"
                aria-checked={picked}
                disabled={isSubmitted}
                onClick={() => setSelectedMcq(idx)}
                className={[
                  "flex items-center justify-center gap-2 rounded-md border px-4 py-3 text-sm font-medium transition-colors",
                  isRightOption
                    ? "border-ink bg-bg text-ink"
                    : isWrongPick
                      ? "border-accent bg-bg text-accent-ink"
                      : picked
                        ? "border-ink bg-bg text-ink"
                        : "border-rule-strong bg-panel text-ink hover:border-ink",
                  isSubmitted ? "cursor-default" : "",
                ].join(" ")}
              >
                <span>{opt}</span>
                {isRightOption ? (
                  <span aria-hidden="true" className="font-mono text-xs">
                    ✓
                  </span>
                ) : isWrongPick ? (
                  <span aria-hidden="true" className="font-mono text-xs">
                    ✗
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>

        {!isSubmitted ? (
          <div className="mt-4">
            <button
              type="button"
              disabled={selectedMcq === null}
              onClick={() => {
                if (selectedMcq !== null) onSubmit(selectedMcq);
              }}
              className="rounded-full bg-accent px-5 py-2 text-sm font-medium text-on-accent transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Check answer
            </button>
          </div>
        ) : (
          <div
            role="status"
            className="mt-4 rounded-md border hairline bg-bg px-4 py-3 text-sm"
          >
            <p className={correct ? "font-medium text-ink" : "font-medium text-accent-ink"}>
              {correct ? "✓ Correct!" : "✗ Not quite."}
            </p>
            <p className="mt-1 text-muted">{question.explanation}</p>
          </div>
        )}
      </section>
    );
  }

  // 5. Standard MCQ question
  return (
    <section
      aria-label={label}
      className="rounded-lg border border-rule-strong bg-panel p-5 sm:p-6"
    >
      {headerBar}
      <h3 className="mt-1.5 font-display text-2xl leading-snug">{question.prompt}</h3>

      <div className="mt-4 space-y-2" role="radiogroup" aria-label={question.prompt}>
        {question.options.map((opt, idx) => {
          const picked = isSubmitted ? submittedAnswer === idx : selectedMcq === idx;
          const isRightOption = isSubmitted && idx === question.correct_index;
          const isWrongPick = isSubmitted && picked && idx !== question.correct_index;

          return (
            <button
              key={idx}
              type="button"
              role="radio"
              aria-checked={picked}
              disabled={isSubmitted}
              onClick={() => setSelectedMcq(idx)}
              className={[
                "flex w-full items-start gap-3 rounded-md border px-4 py-3 text-left text-sm transition-colors",
                isRightOption
                  ? "border-ink bg-bg font-medium text-ink"
                  : isWrongPick
                    ? "border-accent bg-bg text-accent-ink"
                    : picked
                      ? "border-ink bg-bg text-ink"
                      : "border-rule-strong bg-panel text-ink hover:border-ink",
                isSubmitted ? "cursor-default" : "",
              ].join(" ")}
            >
              <span className="mt-0.5 shrink-0 font-mono text-xs text-muted">
                {LETTERS[idx] ?? idx + 1}.
              </span>
              <span className="flex-1">{opt}</span>
              {isRightOption ? (
                <span aria-hidden="true" className="font-mono text-xs">
                  ✓
                </span>
              ) : isWrongPick ? (
                <span aria-hidden="true" className="font-mono text-xs">
                  ✗
                </span>
              ) : null}
            </button>
          );
        })}
      </div>

      {!isSubmitted ? (
        <div className="mt-4">
          <button
            type="button"
            disabled={selectedMcq === null}
            onClick={() => {
              if (selectedMcq !== null) onSubmit(selectedMcq);
            }}
            className="rounded-full bg-accent px-5 py-2 text-sm font-medium text-on-accent transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Check answer
          </button>
        </div>
      ) : (
        <div
          role="status"
          className="mt-4 rounded-md border hairline bg-bg px-4 py-3 text-sm"
        >
          <p className={correct ? "font-medium text-ink" : "font-medium text-accent-ink"}>
            {correct ? "✓ Correct!" : "✗ Not quite."}
          </p>
          <p className="mt-1 text-muted">{question.explanation}</p>
        </div>
      )}
    </section>
  );
}
