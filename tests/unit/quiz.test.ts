import { describe, expect, it } from "vitest";
import {
  computeMedal,
  higherMedal,
  isQuestionCorrect,
  MEDAL_META,
  resolveMedal,
  scoreQuiz,
  type QuizAnswer,
} from "@/lib/quiz";
import { gradeWithRubricFallback } from "@/app/api/grade/route";
import type { ComprehensionGrade, Question } from "@/lib/types";

const practiceSample: Question[] = [
  {
    id: "P1",
    kind: "practice",
    type: "mcq",
    after_scene: null,
    prompt: "Where does sound start in a trumpet?",
    options: ["Metal", "Lips", "Valve", "Bell"],
    correct_index: 1,
    points: 1,
    explanation: "Lips buzz to start the sound.",
  },
  {
    id: "P2",
    kind: "practice",
    type: "true_false",
    after_scene: null,
    prompt: "Pressing a valve sends air through extra tubing to lower the note.",
    options: ["True", "False"],
    correct_index: 0,
    points: 1,
    explanation: "Extra tubing lengthens the air column.",
  },
  {
    id: "P3",
    kind: "practice",
    type: "gap_fill",
    after_scene: null,
    prompt: "Spreading practice lets the sleeping brain _______ the skill _______.",
    options: [],
    correct_index: null,
    correct_answer: "lock in",
    points: 1,
    explanation: "Lock in means consolidate permanently.",
  },
  {
    id: "P4",
    kind: "practice",
    type: "ordering",
    after_scene: null,
    prompt: "Put the path of the sound in order:",
    options: ["bell", "lips", "tubing", "mouthpiece"],
    correct_order: ["lips", "mouthpiece", "tubing", "bell"],
    correct_index: null,
    points: 1,
    explanation: "Lips → mouthpiece → tubing → bell",
  },
  {
    id: "P5",
    kind: "practice",
    type: "comprehension",
    after_scene: null,
    prompt: "How do valves lower pitch? (6 pts)",
    options: [],
    correct_index: null,
    rubric:
      "TRUE | Understanding (3 pts): Pressing a valve redirects air through extra tubing, lengthening the air path to produce a lower note | Wording (3 pts): Full sentence using passage vocabulary (e.g., tubing, stretch, tighten)",
    points: 6,
    explanation: "3 pts understanding + 3 pts wording.",
  },
];

const fullSentenceGrade: ComprehensionGrade = {
  answer:
    "Pressing a valve redirects the air through extra tubing so the longer path produces a lower pitch, unlike when players tighten or stretch their lips.",
  factualAccuracy: true,
  understandingScore: 3,
  wordingScore: 3,
  totalPoints: 6,
  feedback: "Accurate full sentence using target vocabulary.",
  gradedBy: "gemini",
};

describe("quiz scoring across 5 question types and medal tiers", () => {
  it("grades MCQ, True/False, Gap-fill, Ordering, and Comprehension items", () => {
    expect(isQuestionCorrect(practiceSample[0], 1)).toBe(true);
    expect(isQuestionCorrect(practiceSample[0], 0)).toBe(false);

    expect(isQuestionCorrect(practiceSample[1], 0)).toBe(true);
    expect(isQuestionCorrect(practiceSample[1], 1)).toBe(false);

    expect(isQuestionCorrect(practiceSample[2], "  Lock  in. ")).toBe(true);
    expect(isQuestionCorrect(practiceSample[2], "cram")).toBe(false);

    expect(isQuestionCorrect(practiceSample[3], ["Lips", "mouthpiece", "tubing", "bell"])).toBe(true);
    expect(isQuestionCorrect(practiceSample[3], ["bell", "lips", "tubing", "mouthpiece"])).toBe(false);

    expect(isQuestionCorrect(practiceSample[4], fullSentenceGrade)).toBe(true);
    expect(
      isQuestionCorrect(practiceSample[4], {
        ...fullSentenceGrade,
        wordingScore: 2,
        totalPoints: 5,
      }),
    ).toBe(false);
  });

  it("computes weighted points, Gold/Silver/Bronze medals, and missed question IDs", () => {
    const perfectAnswers: Record<string, QuizAnswer> = {
      P1: 1,
      P2: 0,
      P3: "lock in",
      P4: ["lips", "mouthpiece", "tubing", "bell"],
      P5: fullSentenceGrade,
    };
    expect(scoreQuiz(practiceSample, perfectAnswers)).toEqual({
      correct: 5,
      total: 5,
      earnedPoints: 10,
      maxPoints: 10,
      percentage: 100,
      medal: "gold",
      missedIds: [],
    });

    const silverAnswers: Record<string, QuizAnswer> = {
      ...perfectAnswers,
      P1: 0, // miss 1 pt -> 9/10 = 90% Silver
      P3: "wrong", // miss 1 pt -> 8/10 = 80% Silver
    };
    const silverRes = scoreQuiz(practiceSample, silverAnswers);
    expect(silverRes.percentage).toBe(80);
    expect(silverRes.medal).toBe("silver");
    expect(silverRes.missedIds).toEqual(["P1", "P3"]);

    expect(computeMedal(100)).toBe("gold");
    expect(computeMedal(85)).toBe("silver");
    expect(computeMedal(70)).toBe("bronze");
    expect(computeMedal(69)).toBeNull();
    expect(higherMedal("bronze", "silver")).toBe("silver");
    expect(higherMedal("gold", "bronze")).toBe("gold");
  });

  it("enforces full-sentence wording in the rubric fallback grader", () => {
    const rubric = practiceSample[4].rubric!;
    const fragment = gradeWithRubricFallback("extra tubing lower note", rubric);
    expect(fragment.wordingScore).toBeLessThanOrEqual(1);

    const complete = gradeWithRubricFallback(
      "Pressing a valve redirects air through extra tubing, lengthening the path to make a lower note while players stretch or tighten their lips.",
      rubric,
    );
    expect(complete.factualAccuracy).toBe(true);
    expect(complete.totalPoints).toBe(6);
  });
});

describe("landing-page medal resolution", () => {
  it("prefers the stored medal and falls back to the quiz score", () => {
    expect(resolveMedal("gold", 72)).toBe("gold");
    expect(resolveMedal(null, 100)).toBe("gold");
    expect(resolveMedal(undefined, 85)).toBe("silver");
    expect(resolveMedal(null, 70)).toBe("bronze");
    expect(resolveMedal(null, 69)).toBeNull();
    expect(resolveMedal(undefined, null)).toBeNull();
  });

  it("exposes labels for every medal tier", () => {
    expect(MEDAL_META.gold.label).toBe("Gold");
    expect(MEDAL_META.silver.label).toBe("Silver");
    expect(MEDAL_META.bronze.label).toBe("Bronze");
  });
});
