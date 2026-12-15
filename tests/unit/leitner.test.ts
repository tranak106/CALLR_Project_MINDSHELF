import { describe, expect, it } from "vitest";
import { isCardDue, LEITNER_INTERVAL_DAYS, reviewCard } from "@/lib/leitner";

describe("Leitner 5-box scheduler", () => {
  const base = new Date("2026-12-15T12:00:00.000Z");

  it("promotes a card up one box on a correct answer and schedules next_review_at", () => {
    const r1 = reviewCard(1, true, base);
    expect(r1.box).toBe(2);
    expect(Date.parse(r1.next_review_at) - base.getTime()).toBe(
      LEITNER_INTERVAL_DAYS[2] * 86_400_000,
    );

    const r4 = reviewCard(4, true, base);
    expect(r4.box).toBe(5);
    expect(Date.parse(r4.next_review_at) - base.getTime()).toBe(
      LEITNER_INTERVAL_DAYS[5] * 86_400_000,
    );
  });

  it("caps promotion at box 5", () => {
    const r5 = reviewCard(5, true, base);
    expect(r5.box).toBe(5);
  });

  it("resets any box back to box 1 on a wrong answer", () => {
    const r = reviewCard(4, false, base);
    expect(r.box).toBe(1);
    expect(Date.parse(r.next_review_at) - base.getTime()).toBe(
      LEITNER_INTERVAL_DAYS[1] * 86_400_000,
    );
  });

  it("detects due and future cards accurately", () => {
    expect(isCardDue("2026-12-15T12:00:00.000Z", base)).toBe(true);
    expect(isCardDue("2026-12-14T12:00:00.000Z", base)).toBe(true);
    expect(isCardDue("2026-12-16T12:00:00.000Z", base)).toBe(false);
    expect(isCardDue("invalid-date", base)).toBe(true);
  });
});
