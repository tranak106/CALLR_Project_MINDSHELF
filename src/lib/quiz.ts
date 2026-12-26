import type { ComprehensionGrade, Question } from "./types";

/**
 * Answer payload across all 5 question types:
 * - MCQ / True-False: selected option index (number)
 * - Gap-fill: typed word/phrase (string)
 * - Ordering (Reorder): ordered array of block labels (string[])
 * - Comprehension: AI-graded full-sentence rubric result (ComprehensionGrade)
 */
export type QuizAnswer = number | string | string[] | ComprehensionGrade;

/** Practice tests pass from this percentage. */
export const PASS_MARK = 70;

export interface QuizScore {
  correct: number;
  total: number;
  earnedPoints: number;
  maxPoints: number;
  percentage: number;
  missedIds: string[];
}

export function isComprehensionGrade(val: unknown): val is ComprehensionGrade {
  return (
    Boolean(val) &&
    typeof val === "object" &&
    !Array.isArray(val) &&
    typeof (val as ComprehensionGrade).totalPoints === "number" &&
    typeof (val as ComprehensionGrade).answer === "string"
  );
}

export function normaliseGapAnswer(raw: string): string {
  return raw
    .trim()
    .replace(/^["'“”‘’]+|["'“”‘’.!,?;:]+$/g, "")
    .replace(/\s+/g, " ")
    .toLowerCase();
}

export function getQuestionMaxPoints(question: Question): number {
  return question.points ?? (question.type === "comprehension" ? 6 : 1);
}

export function getQuestionEarnedPoints(question: Question, answer: QuizAnswer | undefined): number {
  if (answer === undefined) return 0;
  const maxPts = getQuestionMaxPoints(question);

  if (question.type === "comprehension") {
    if (!isComprehensionGrade(answer)) return 0;
    return Math.max(0, Math.min(maxPts, Math.round(answer.totalPoints)));
  }

  if (question.type === "ordering") {
    if (!Array.isArray(answer) || !question.correct_order) return 0;
    if (answer.length !== question.correct_order.length) return 0;
    const match = question.correct_order.every(
      (expected, i) => expected.trim().toLowerCase() === String(answer[i] ?? "").trim().toLowerCase(),
    );
    return match ? maxPts : 0;
  }

  if (question.type === "gap_fill") {
    if (typeof answer !== "string" || !question.correct_answer) return 0;
    const expectedVariants = question.correct_answer
      .split("/")
      .map((s) => normaliseGapAnswer(s))
      .filter(Boolean);
    return expectedVariants.includes(normaliseGapAnswer(answer)) ? maxPts : 0;
  }

  // MCQ and True/False
  return typeof answer === "number" && answer === question.correct_index ? maxPts : 0;
}

export function isQuestionCorrect(question: Question, answer: QuizAnswer | undefined): boolean {
  if (answer === undefined) return false;
  const maxPts = getQuestionMaxPoints(question);
  const earned = getQuestionEarnedPoints(question, answer);
  if (question.type === "comprehension") {
    return isComprehensionGrade(answer) && answer.factualAccuracy && earned >= maxPts;
  }
  return earned >= maxPts;
}

export function scoreQuiz(questions: Question[], answers: Record<string, QuizAnswer>): QuizScore {
  const total = questions.length;
  if (total === 0) {
    return {
      correct: 0,
      total: 0,
      earnedPoints: 0,
      maxPoints: 0,
      percentage: 0,
      missedIds: [],
    };
  }

  let correct = 0;
  let earnedPoints = 0;
  let maxPoints = 0;
  const missedIds: string[] = [];

  for (const q of questions) {
    const qMax = getQuestionMaxPoints(q);
    const qEarned = getQuestionEarnedPoints(q, answers[q.id]);
    maxPoints += qMax;
    earnedPoints += qEarned;

    if (isQuestionCorrect(q, answers[q.id])) {
      correct += 1;
    } else if (answers[q.id] !== undefined) {
      missedIds.push(q.id);
    }
  }

  const percentage = maxPoints > 0 ? Math.round((earnedPoints / maxPoints) * 100) : 0;
  return {
    correct,
    total,
    earnedPoints,
    maxPoints,
    percentage,
    missedIds,
  };
}
