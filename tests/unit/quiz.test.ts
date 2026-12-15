import { describe, expect, it } from "vitest";
import { isQuestionCorrect, scoreQuiz } from "@/lib/quiz";
import type { Question } from "@/lib/types";

const sampleQuestions: Question[] = [
  {
    id: "Q1",
    kind: "checkpoint",
    type: "mcq",
    after_scene: 1,
    prompt: "Where does sound start in a trumpet?",
    options: ["Metal", "Lips", "Valve", "Bell"],
    correct_index: 1,
    explanation: "Lips buzz to start the sound.",
  },
  {
    id: "Q2",
    kind: "hook",
    type: "ordering",
    after_scene: null,
    prompt: "Put the path of the sound in order:",
    options: ["bell", "lips", "tubing", "mouthpiece"],
    correct_order: ["lips", "mouthpiece", "tubing", "bell"],
    correct_index: null,
    explanation: "Lips → mouthpiece → tubing → bell",
  },
];

describe("quiz scoring", () => {
  it("grades MCQ answers accurately", () => {
    expect(isQuestionCorrect(sampleQuestions[0], 1)).toBe(true);
    expect(isQuestionCorrect(sampleQuestions[0], 0)).toBe(false);
    expect(isQuestionCorrect(sampleQuestions[0], undefined)).toBe(false);
  });

  it("grades 4-block ordering questions by exact order (case-insensitive)", () => {
    expect(isQuestionCorrect(sampleQuestions[1], ["Lips", "mouthpiece", "tubing", "bell"])).toBe(true);
    expect(isQuestionCorrect(sampleQuestions[1], ["mouthpiece", "lips", "tubing", "bell"])).toBe(false);
    expect(isQuestionCorrect(sampleQuestions[1], ["lips", "mouthpiece"])).toBe(false);
  });

  it("computes percentage scores across mixed MCQ and ordering questions", () => {
    expect(scoreQuiz(sampleQuestions, { Q1: 1, Q2: ["lips", "mouthpiece", "tubing", "bell"] })).toEqual({
      correct: 2,
      total: 2,
      percentage: 100,
    });
    expect(scoreQuiz(sampleQuestions, { Q1: 1, Q2: ["bell", "lips", "tubing", "mouthpiece"] })).toEqual({
      correct: 1,
      total: 2,
      percentage: 50,
    });
    expect(scoreQuiz([], {})).toEqual({ correct: 0, total: 0, percentage: 0 });
  });
});
