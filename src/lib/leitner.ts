/**
 * 5-box Leitner spaced-repetition scheduler.
 *
 * Intervals (days):
 *   Box 1 -> 1 day
 *   Box 2 -> 2 days
 *   Box 3 -> 4 days
 *   Box 4 -> 7 days
 *   Box 5 -> 14 days
 *
 * Correct answer moves the card up one box (capped at 5).
 * Wrong answer resets the card to Box 1.
 */

export type LeitnerBox = 1 | 2 | 3 | 4 | 5;

export const LEITNER_INTERVAL_DAYS: Record<LeitnerBox, number> = {
  1: 1,
  2: 2,
  3: 4,
  4: 7,
  5: 14,
};

const MS_PER_DAY = 86_400_000;

export interface ReviewOutcome {
  box: LeitnerBox;
  next_review_at: string;
}

export function reviewCard(
  currentBox: LeitnerBox,
  correct: boolean,
  now: Date = new Date(),
): ReviewOutcome {
  const nextBox: LeitnerBox = correct
    ? (Math.min(5, currentBox + 1) as LeitnerBox)
    : 1;
  const days = LEITNER_INTERVAL_DAYS[nextBox];
  const nextDate = new Date(now.getTime() + days * MS_PER_DAY);
  return {
    box: nextBox,
    next_review_at: nextDate.toISOString(),
  };
}

export function isCardDue(nextReviewAt: string, now: Date = new Date()): boolean {
  const ts = Date.parse(nextReviewAt);
  if (Number.isNaN(ts)) return true;
  return ts <= now.getTime();
}
