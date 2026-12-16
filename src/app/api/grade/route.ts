import { NextResponse } from "next/server";
import type { ComprehensionGrade } from "@/lib/types";

const GEMINI_ENDPOINT =
  "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent";

interface GradeRequestBody {
  questionId?: string;
  prompt?: string;
  rubric?: string;
  explanation?: string;
  studentAnswer?: string;
  passageContext?: string;
}

function clampScore(n: unknown, max: number): number {
  const num = typeof n === "number" && Number.isFinite(n) ? Math.round(n) : 0;
  return Math.max(0, Math.min(max, num));
}

function isFullSentence(text: string): boolean {
  const trimmed = text.trim();
  const words = trimmed.split(/\s+/).filter(Boolean);
  if (words.length < 5) return false;
  return /[.!?]["')]*$/.test(trimmed) || words.length >= 8;
}

/**
 * Deterministic rubric-based fallback used only when GEMINI_API_KEY is absent or unreachable.
 * Parses the Practise tab's Answer column:
 *   "TRUE | Understanding (3 pts): <meaning> | Wording (3 pts): Full sentence using passage vocabulary (e.g., w1, w2, w3)"
 */
export function gradeWithRubricFallback(
  studentAnswer: string,
  rubric: string,
): ComprehensionGrade {
  const trimmed = studentAnswer.trim();
  const lower = trimmed.toLowerCase();
  const words = trimmed.split(/\s+/).filter(Boolean);

  if (words.length < 3) {
    return {
      answer: trimmed,
      factualAccuracy: false,
      understandingScore: 0,
      wordingScore: 0,
      totalPoints: 0,
      feedback: "Please write a complete sentence answering the question using ideas from the passage.",
      gradedBy: "fallback",
    };
  }

  // Extract target vocabulary list from "(e.g., a, b, c)"
  const egMatch = rubric.match(/e\.g\.,?\s*([^)]+)\)/i);
  const vocabTargets = egMatch
    ? egMatch[1]
        .split(",")
        .map((w) => w.trim().toLowerCase())
        .filter(Boolean)
    : [];

  // Extract content keywords (>=5 chars) from the Understanding clause
  const undMatch = rubric.match(/Understanding\s*\(\d+\s*pts?\)\s*:\s*([^|]+)/i);
  const undClause = undMatch ? undMatch[1] : rubric;
  const stop = new Set([
    "about",
    "after",
    "before",
    "between",
    "their",
    "there",
    "these",
    "those",
    "which",
    "while",
    "using",
    "instead",
    "rather",
    "shows",
    "showed",
  ]);
  const conceptWords = Array.from(
    new Set(
      (undClause.toLowerCase().match(/[a-z]{5,}/g) ?? []).filter((w) => !stop.has(w)),
    ),
  );

  const matchedConcepts = conceptWords.filter((cw) => lower.includes(cw.slice(0, Math.max(5, cw.length - 2))));
  const matchedVocab = vocabTargets.filter((vw) => lower.includes(vw.slice(0, Math.max(4, vw.length - 2))));

  const conceptRatio = conceptWords.length > 0 ? matchedConcepts.length / Math.min(4, conceptWords.length) : 0;
  const understandingScore =
    conceptRatio >= 0.75 ? 3 : conceptRatio >= 0.45 ? 2 : conceptRatio > 0 ? 1 : 0;

  const fullSent = isFullSentence(trimmed);
  let wordingScore = 0;
  if (understandingScore > 0) {
    if (fullSent && matchedVocab.length >= 2) wordingScore = 3;
    else if (fullSent && matchedVocab.length >= 1) wordingScore = 2;
    else if (fullSent || matchedVocab.length >= 1) wordingScore = 1;
  }

  const factualAccuracy = understandingScore >= 2;
  const totalPoints = understandingScore + wordingScore;

  const missingVocabHint =
    vocabTargets.length > 0 && matchedVocab.length < 2
      ? ` Try weaving in passage terms such as "${vocabTargets.slice(0, 3).join('", "')}".`
      : "";
  const sentenceHint = !fullSent ? " Write a full grammatical sentence ending with punctuation." : "";

  const feedback =
    totalPoints === 6
      ? "Clear, accurate full-sentence explanation that uses key vocabulary from the passage."
      : factualAccuracy
        ? `Good understanding of the main idea (${understandingScore}/3 understanding, ${wordingScore}/3 wording).${sentenceHint}${missingVocabHint}`
        : `Your answer misses key details from the passage.${sentenceHint}${missingVocabHint}`;

  return {
    answer: trimmed,
    factualAccuracy,
    understandingScore,
    wordingScore,
    totalPoints,
    feedback,
    gradedBy: "fallback",
  };
}

import { getCatalog } from "@/lib/catalog";

async function gradePayload(body: GradeRequestBody): Promise<NextResponse> {
  const questionId = String(body.questionId ?? "").trim();
  const prompt = String(body.prompt ?? "").trim();
  const rubric = String(body.rubric ?? "").trim();
  const explanation = String(body.explanation ?? "").trim();
  const studentAnswer = String(body.studentAnswer ?? "").trim();
  let passageContext = String(body.passageContext ?? "").trim();

  if (!passageContext && questionId) {
    const code = questionId.split("-")[0]?.toUpperCase();
    const lesson = getCatalog().lessons.find((l) => l.passage_code === code);
    if (lesson) {
      passageContext = lesson.scenes
        .map((s) => `Scene ${s.index} (${s.title}): ${s.text}`)
        .join("\n\n");
    }
  }

  if (!prompt || !rubric) {
    return NextResponse.json({ error: "Missing prompt or grading rubric" }, { status: 400 });
  }

  if (studentAnswer.split(/\s+/).filter(Boolean).length < 2) {
    const emptyGrade: ComprehensionGrade = {
      answer: studentAnswer,
      factualAccuracy: false,
      understandingScore: 0,
      wordingScore: 0,
      totalPoints: 0,
      feedback: "Please write your answer in a complete English sentence before submitting.",
      gradedBy: "fallback",
    };
    return NextResponse.json(emptyGrade);
  }

  const apiKey = process.env.GEMINI_API_KEY?.trim();
  const forceFallback = process.env.GRADE_FALLBACK_ONLY === "1";

  if (!apiKey || forceFallback) {
    return NextResponse.json(gradeWithRubricFallback(studentAnswer, rubric));
  }

  const systemInstruction = [
    "You are an encouraging, rigorous CLIL English reading teacher grading a high-school student's full-sentence comprehension answer on a 6-point rubric (3 points Understanding + 3 points Wording).",
    "Use ONLY the provided passage text and the teacher's Answer-column grading rubric.",
    "Scoring rules:",
    "1. factualAccuracy (boolean): true if the student's core claim aligns with the passage and rubric; false if factually incorrect, contradictory, or off-topic.",
    "2. understandingScore (0 to 3 integer): 3 = accurately and completely explains the target concept(s) in the rubric; 2 = mostly accurate but misses one secondary detail; 1 = vague or partial understanding; 0 = incorrect or irrelevant.",
    "3. wordingScore (0 to 3 integer): The student MUST answer in a complete grammatical English sentence. If the student wrote only isolated keywords or a sentence fragment, cap wordingScore at 1 maximum. Award 3 for a clear, grammatical full sentence that naturally uses relevant passage vocabulary from the rubric; 2 for a clear full sentence with limited passage vocabulary or minor grammar slips; 1 for fragments or awkward phrasing; 0 if unintelligible or off-topic.",
    "4. feedback (string): 1 to 2 concise sentences addressed directly to the student ('Your sentence...'). Praise what is accurate and, if total < 6, name the exact missing idea or vocabulary terms to reach 6/6.",
  ].join("\n");

  const userContent = [
    `PASSAGE CONTEXT:\n${passageContext || "(Use rubric details below)"}`,
    `QUESTION:\n${prompt}`,
    `TEACHER GRADING RUBRIC (from Practise tab Answer column):\n${rubric}`,
    explanation ? `RUBRIC NOTES:\n${explanation}` : "",
    `STUDENT ANSWER:\n${studentAnswer}`,
  ]
    .filter(Boolean)
    .join("\n\n");

  try {
    const res = await fetch(GEMINI_ENDPOINT, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey,
      },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemInstruction }] },
        contents: [{ role: "user", parts: [{ text: userContent }] }],
        generationConfig: {
          temperature: 0.1,
          responseMimeType: "application/json",
          responseSchema: {
            type: "OBJECT",
            properties: {
              factualAccuracy: { type: "BOOLEAN" },
              understandingScore: { type: "INTEGER" },
              wordingScore: { type: "INTEGER" },
              feedback: { type: "STRING" },
            },
            required: ["factualAccuracy", "understandingScore", "wordingScore", "feedback"],
          },
        },
      }),
      cache: "no-store",
    });

    if (!res.ok) {
      return NextResponse.json(gradeWithRubricFallback(studentAnswer, rubric));
    }

    const data = (await res.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const rawJson = data.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawJson) {
      return NextResponse.json(gradeWithRubricFallback(studentAnswer, rubric));
    }

    const parsed = JSON.parse(rawJson) as {
      factualAccuracy?: boolean;
      understandingScore?: number;
      wordingScore?: number;
      feedback?: string;
    };

    const understandingScore = clampScore(parsed.understandingScore, 3);
    let wordingScore = clampScore(parsed.wordingScore, 3);
    if (!isFullSentence(studentAnswer) && wordingScore > 1) {
      wordingScore = 1;
    }
    const factualAccuracy = Boolean(parsed.factualAccuracy) && understandingScore > 0;
    const totalPoints = understandingScore + wordingScore;

    const grade: ComprehensionGrade = {
      answer: studentAnswer,
      factualAccuracy,
      understandingScore,
      wordingScore,
      totalPoints,
      feedback:
        typeof parsed.feedback === "string" && parsed.feedback.trim()
          ? parsed.feedback.trim()
          : "Reviewed against the passage rubric.",
      gradedBy: "gemini",
    };
    return NextResponse.json(grade);
  } catch {
    return NextResponse.json(gradeWithRubricFallback(studentAnswer, rubric));
  }
}

export async function POST(req: Request) {
  let body: GradeRequestBody;
  try {
    body = (await req.json()) as GradeRequestBody;
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }
  return gradePayload(body);
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  return gradePayload({
    questionId: searchParams.get("questionId") ?? "",
    prompt: searchParams.get("prompt") ?? "",
    rubric: searchParams.get("rubric") ?? "",
    explanation: searchParams.get("explanation") ?? "",
    studentAnswer: searchParams.get("studentAnswer") ?? "",
  });
}
