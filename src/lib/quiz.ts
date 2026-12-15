import type { Question } from "./types";

/** Answer payload: option index for MCQ, or ordered array of block labels for ordering. */
export type QuizAnswer = number | string[];

export interface QuizScore {
  correct: number;
  total: number;
  percentage: number;
}

export function isQuestionCorrect(question: Question, answer: QuizAnswer | undefined): boolean {
  if (answer === undefined) return false;
  if (question.type === "ordering") {
    if (!Array.isArray(answer) || !question.correct_order) return false;
    if (answer.length !== question.correct_order.length) return false;
    return question.correct_order.every(
      (expected, i) => expected.trim().toLowerCase() === String(answer[i] ?? "").trim().toLowerCase(),
    );
  }
  return typeof answer === "number" && answer === question.correct_index;
}

export function scoreQuiz(questions: Question[], answers: Record<string, QuizAnswer>): QuizScore {
  const total = questions.length;
  if (total === 0) return { correct: 0, total: 0, percentage: 0 };
  let correct = 0;
  for (const q of questions) {
    if (isQuestionCorrect(q, answers[q.id])) correct += 1;
  }
  return {
    correct,
    total,
    percentage: Math.round((correct / total) * 100),
  };
}
