"use client";

import { useState } from "react";
import type { Question } from "@/lib/types";
import { isQuestionCorrect, type QuizAnswer } from "@/lib/quiz";

interface QuestionCardProps {
  question: Question;
  label: string;
  submittedAnswer?: QuizAnswer;
  onSubmit: (answer: QuizAnswer) => void;
}

const LETTERS = ["A", "B", "C", "D", "E", "F"];

export function QuestionCard({ question, label, submittedAnswer, onSubmit }: QuestionCardProps) {
  const [selectedMcq, setSelectedMcq] = useState<number | null>(
    typeof submittedAnswer === "number" ? submittedAnswer : null,
  );
  const [ordered, setOrdered] = useState<string[]>(
    Array.isArray(submittedAnswer) ? submittedAnswer : [],
  );

  const isSubmitted = submittedAnswer !== undefined;
  const correct = isSubmitted ? isQuestionCorrect(question, submittedAnswer) : false;

  if (question.type === "ordering") {
    const remaining = question.options.filter((opt) => !ordered.includes(opt));
    const ready = ordered.length === question.options.length;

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
        <p className="label">{label} · Ordering</p>
        <h3 className="mt-1.5 font-display text-2xl leading-snug">{question.prompt}</h3>
        <p className="mt-1 text-sm text-muted">
          Click each word block in order from first to last, or use the arrows to rearrange.
        </p>

        {/* Ordered slots (1..4) */}
        <div className="mt-4">
          <p className="label mb-2">Your order</p>
          <ol className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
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
                    "flex min-h-[58px] flex-col items-center justify-center rounded-md border px-3 py-2 text-center",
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
                        className="capitalize hover:underline disabled:no-underline"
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

        {/* Word bank (remaining blocks) */}
        {!isSubmitted && remaining.length > 0 ? (
          <div className="mt-4">
            <p className="label mb-2">Word blocks</p>
            <div className="flex flex-wrap gap-2">
              {remaining.map((word) => (
                <button
                  key={word}
                  type="button"
                  onClick={() => addBlock(word)}
                  className="rounded-md border border-rule-strong bg-bg px-4 py-2 text-sm font-medium capitalize text-ink transition-colors hover:border-ink"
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
            <p className="mt-1 text-muted">{question.explanation}</p>
          </div>
        )}
      </section>
    );
  }

  // Standard MCQ question
  return (
    <section
      aria-label={label}
      className="rounded-lg border border-rule-strong bg-panel p-5 sm:p-6"
    >
      <p className="label">{label}</p>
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
