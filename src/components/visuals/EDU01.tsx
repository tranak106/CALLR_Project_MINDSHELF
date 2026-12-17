"use client";

import { useState } from "react";
import { VisualFrame } from "./VisualFrame";
import { createLessonVisual } from "./registry";
import type { SceneVisualRendererProps } from "./types";
import { useScenePlayback } from "./useScenePlayback";

export const EDU01_SCENES = [1, 2, 3, 4] as const;

type ConsolidationStage = 0 | 1 | 2;

const STAGE_META: readonly {
  id: ConsolidationStage;
  button: string;
  heading: string;
  hippoStatus: string;
  cortexStatus: string;
}[] = [
  {
    id: 0,
    button: "1. Study session",
    heading: "New facts fire in the hippocampus",
    hippoStatus: "Temporary neuron network active",
    cortexStatus: "Long-term pathways quiet",
  },
  {
    id: 1,
    button: "2. Rest & sleep",
    heading: "Signals transfer between sessions & during sleep",
    hippoStatus: "Replaying new memory traces",
    cortexStatus: "Gradual transfer underway",
  },
  {
    id: 2,
    button: "3. Long-term storage",
    heading: "Consolidated in the neocortex",
    hippoStatus: "Ready for new facts",
    cortexStatus: "Stored in neocortex network",
  },
];

function Edu01Scene1({ passageCode, scene, totalScenes, accentColor }: SceneVisualRendererProps) {
  const playback = useScenePlayback({ durationMs: 6600 });
  const [manualStage, setManualStage] = useState<ConsolidationStage | null>(null);

  const autoStage: ConsolidationStage =
    playback.progress < 0.34 ? 0 : playback.progress < 0.7 ? 1 : 2;
  const activeStage: ConsolidationStage = playback.isPlaying
    ? autoStage
    : (manualStage ?? (playback.progress > 0 ? autoStage : 0));

  const meta = STAGE_META[activeStage];
  const pulseT =
    activeStage === 0 ? 0.15 : activeStage === 1 ? 0.55 : 0.92;

  const selectStage = (stage: ConsolidationStage) => {
    setManualStage(stage);
    playback.setManualProgress(stage === 0 ? 0.15 : stage === 1 ? 0.52 : 0.95);
  };

  return (
    <VisualFrame
      passageCode={passageCode}
      scene={scene}
      totalScenes={totalScenes}
      accentColor={accentColor}
      stageLabel="Memory lab"
      notToScale
      srDescription="Schematic brain cutaway comparing temporary neuron firing in the inner hippocampus during study with gradual transfer to the outer neocortex between study sessions and during sleep."
      liveAnnouncement={`Stage ${activeStage + 1}: ${meta.heading}. Hippocampus: ${meta.hippoStatus}. Neocortex: ${meta.cortexStatus}.`}
      whatToNotice="New facts fire temporary networks in the hippocampus first, then move into long-term neocortex storage between study sessions and during sleep."
      isPlaying={playback.isPlaying}
      progress={playback.progress}
      onTogglePlay={() => {
        setManualStage(null);
        playback.togglePlay();
      }}
      onReplay={() => {
        setManualStage(null);
        playback.replay();
      }}
      controls={
        <div className="flex flex-col gap-1.5">
          <span className="label">Memory consolidation phase</span>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Memory consolidation phase">
            {STAGE_META.map((item) => {
              const selected = activeStage === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => selectStage(item.id)}
                  className={[
                    "min-h-9 rounded-full border px-3.5 py-1.5 font-mono text-xs transition-colors",
                    selected
                      ? "border-ink bg-ink text-bg"
                      : "border-rule-strong bg-panel text-ink hover:border-ink",
                  ].join(" ")}
                >
                  {item.button}
                </button>
              );
            })}
          </div>
        </div>
      }
    >
      <svg
        viewBox="0 0 560 300"
        role="img"
        aria-label="Brain diagram showing memory pathways moving from the hippocampus to the neocortex"
        className="block h-auto w-full"
      >
        <rect
          x="8"
          y="8"
          width="544"
          height="284"
          rx="12"
          fill="var(--panel)"
          stroke="var(--rule)"
          strokeWidth="1"
        />

        {/* Context header inside stage */}
        <text
          x="26"
          y="34"
          fill="var(--muted)"
          fontSize="12"
          style={{ fontFamily: "var(--font-mono)", letterSpacing: "0.06em" }}
        >
          2006 SURGICAL TRAINEES · SAME TOTAL HOURS STITCHING ARTERIES
        </text>
        <text
          x="26"
          y="56"
          fill="var(--ink)"
          fontSize="17"
          style={{ fontFamily: "var(--font-serif)" }}
        >
          {meta.heading}
        </text>

        {/* Outer Neocortex silhouette */}
        <path
          d="M 102 198 C 82 194, 72 168, 82 144 C 76 116, 98 88, 132 84 C 154 66, 198 64, 232 76 C 266 66, 312 78, 332 106 C 358 122, 362 158, 344 184 C 334 206, 304 214, 276 210 L 246 210 L 236 238 L 210 238 L 204 206 L 138 206 C 122 206, 110 202, 102 198 Z"
          fill={
            activeStage === 2
              ? "color-mix(in oklab, var(--accent-btn) 16%, var(--bg))"
              : "var(--bg)"
          }
          stroke={activeStage >= 1 ? "var(--ink)" : "var(--rule-strong)"}
          strokeWidth={activeStage === 2 ? "2.4" : "1.6"}
        />

        {/* Neocortex outer band highlight */}
        <path
          d="M 104 134 C 110 100, 148 80, 196 80 C 248 80, 298 92, 326 124"
          fill="none"
          stroke={activeStage === 2 ? "var(--accent-btn)" : "var(--muted)"}
          strokeWidth={activeStage === 2 ? "4" : "2"}
          strokeDasharray={activeStage === 2 ? undefined : "5 4"}
          strokeLinecap="round"
        />

        {/* Neocortex long-term nodes */}
        {[
          { cx: 132, cy: 108 },
          { cx: 184, cy: 92 },
          { cx: 244, cy: 94 },
          { cx: 298, cy: 114 },
        ].map((pt, i) => (
          <g key={i}>
            <circle
              cx={pt.cx}
              cy={pt.cy}
              r={activeStage === 2 ? "8" : "6"}
              fill={activeStage === 2 ? "var(--accent-btn)" : "var(--panel)"}
              stroke={activeStage >= 1 ? "var(--ink)" : "var(--muted)"}
              strokeWidth="1.8"
            />
            {i > 0 && (
              <line
                x1={[132, 184, 244][i - 1]}
                y1={[108, 92, 94][i - 1]}
                x2={pt.cx}
                y2={pt.cy}
                stroke={activeStage === 2 ? "var(--accent-btn)" : "var(--rule-strong)"}
                strokeWidth={activeStage === 2 ? "2.4" : "1.2"}
              />
            )}
          </g>
        ))}

        {/* Inner Hippocampus structure */}
        <path
          d="M 178 168 C 178 148, 206 140, 236 146 C 260 151, 272 168, 260 182 C 248 194, 212 192, 194 182 Z"
          fill={
            activeStage === 0
              ? "color-mix(in oklab, var(--accent-btn) 26%, var(--panel))"
              : "color-mix(in oklab, var(--ink) 10%, var(--panel))"
          }
          stroke={activeStage === 0 ? "var(--accent-btn)" : "var(--ink)"}
          strokeWidth="2.2"
        />

        {/* Hippocampus temporary neuron nodes */}
        {[
          { cx: 198, cy: 166 },
          { cx: 222, cy: 158 },
          { cx: 246, cy: 168 },
        ].map((pt, i) => (
          <circle
            key={i}
            cx={pt.cx}
            cy={pt.cy}
            r={activeStage === 0 ? "6" : "4.5"}
            fill={activeStage <= 1 ? "var(--accent-btn)" : "var(--muted)"}
          />
        ))}

        {/* Consolidation transfer pathways (Hippocampus -> Neocortex) */}
        {[
          { x1: 198, y1: 158, x2: 136, y2: 115 },
          { x1: 222, y1: 152, x2: 186, y2: 99 },
          { x1: 234, y1: 154, x2: 244, y2: 101 },
          { x1: 250, y1: 162, x2: 294, y2: 121 },
        ].map((line, i) => {
          const px = line.x1 + (line.x2 - line.x1) * pulseT;
          const py = line.y1 + (line.y2 - line.y1) * pulseT;
          return (
            <g key={i}>
              <line
                x1={line.x1}
                y1={line.y1}
                x2={line.x2}
                y2={line.y2}
                stroke={activeStage === 1 ? "var(--accent-btn)" : "var(--rule-strong)"}
                strokeWidth={activeStage === 1 ? "2.2" : "1.2"}
                strokeDasharray="4 3"
              />
              {activeStage === 1 && (
                <circle
                  cx={px}
                  cy={py}
                  r="4.5"
                  fill="var(--accent-btn)"
                  stroke="var(--panel)"
                  strokeWidth="1.2"
                />
              )}
            </g>
          );
        })}

        {/* Labels & callouts on right column */}
        <g>
          <rect
            x="374"
            y="80"
            width="160"
            height="78"
            rx="8"
            fill="var(--bg)"
            stroke={activeStage === 2 ? "var(--accent-btn)" : "var(--rule-strong)"}
            strokeWidth={activeStage === 2 ? "2" : "1.2"}
          />
          <text
            x="386"
            y="101"
            fill="var(--ink)"
            fontSize="13"
            fontWeight="600"
            style={{ fontFamily: "var(--font-sans)" }}
          >
            Neocortex
          </text>
          <text
            x="386"
            y="119"
            fill="var(--muted)"
            fontSize="12"
            style={{ fontFamily: "var(--font-sans)" }}
          >
            Long-term storage
          </text>
          <text
            x="386"
            y="141"
            fill={activeStage === 2 ? "var(--accent-ink)" : "var(--ink)"}
            fontSize="11.5"
            style={{ fontFamily: "var(--font-mono)" }}
          >
            {activeStage === 2 ? "● Stored" : activeStage === 1 ? "↗ Receiving" : "○ Waiting"}
          </text>
          <line
            x1="310"
            y1="112"
            x2="374"
            y2="112"
            stroke="var(--rule-strong)"
            strokeWidth="1.2"
          />
        </g>

        <g>
          <rect
            x="374"
            y="174"
            width="160"
            height="78"
            rx="8"
            fill="var(--bg)"
            stroke={activeStage === 0 ? "var(--accent-btn)" : "var(--rule-strong)"}
            strokeWidth={activeStage === 0 ? "2" : "1.2"}
          />
          <text
            x="386"
            y="195"
            fill="var(--ink)"
            fontSize="13"
            fontWeight="600"
            style={{ fontFamily: "var(--font-sans)" }}
          >
            Hippocampus
          </text>
          <text
            x="386"
            y="213"
            fill="var(--muted)"
            fontSize="12"
            style={{ fontFamily: "var(--font-sans)" }}
          >
            Temporary networks
          </text>
          <text
            x="386"
            y="235"
            fill={activeStage === 0 ? "var(--accent-ink)" : "var(--ink)"}
            fontSize="11.5"
            style={{ fontFamily: "var(--font-mono)" }}
          >
            {activeStage === 0 ? "● Firing now" : activeStage === 1 ? "↗ Transferring" : "○ Ready"}
          </text>
          <line
            x1="264"
            y1="176"
            x2="374"
            y2="206"
            stroke="var(--rule-strong)"
            strokeWidth="1.2"
          />
        </g>

        {/* Mode badge at bottom-left */}
        <rect
          x="26"
          y="252"
          width="326"
          height="28"
          rx="14"
          fill="var(--bg)"
          stroke="var(--rule-strong)"
          strokeWidth="1"
        />
        <text
          x="40"
          y="270"
          fill="var(--ink)"
          fontSize="12"
          style={{ fontFamily: "var(--font-mono)" }}
        >
          {activeStage === 0
            ? "Phase 1: Study session (initial encoding)"
            : activeStage === 1
              ? "Phase 2: Between sessions & during sleep"
              : "Phase 3: Long-term recall ready"}
        </text>
      </svg>
    </VisualFrame>
  );
}

type StudyMethod = "reread" | "quiz";
type QuizStep = 0 | 1 | 2;

function Edu01Scene2({ passageCode, scene, totalScenes, accentColor }: SceneVisualRendererProps) {
  const playback = useScenePlayback({ durationMs: 5400 });
  const [method, setMethod] = useState<StudyMethod>("quiz");
  const [manualStep, setManualStep] = useState<QuizStep | null>(null);

  const autoStep: QuizStep =
    playback.progress < 0.34 ? 0 : playback.progress < 0.68 ? 1 : 2;
  const quizStep: QuizStep = playback.isPlaying
    ? autoStep
    : (manualStep ?? (playback.progress > 0 ? autoStep : 0));

  const handleSelectMethod = (next: StudyMethod) => {
    setMethod(next);
    setManualStep(0);
    playback.setManualProgress(0);
  };

  const advanceQuizStep = () => {
    const next: QuizStep = quizStep === 0 ? 1 : quizStep === 1 ? 2 : 0;
    setManualStep(next);
    playback.setManualProgress(next === 0 ? 0.1 : next === 1 ? 0.5 : 0.95);
  };

  const statusText =
    method === "reread"
      ? "Reread & highlight mode: answer sits open on the page, leaving recall pathways untested."
      : quizStep === 0
        ? "Self-quiz step 1: prompt shown without the answer, prompting active retrieval."
        : quizStep === 1
          ? "Self-quiz step 2: illustrative wrong guess activates related memory nodes."
          : "Self-quiz step 3: correction appears and wires strongly into the activated network.";

  return (
    <VisualFrame
      passageCode={passageCode}
      scene={scene}
      totalScenes={totalScenes}
      accentColor={accentColor}
      stageLabel="Memory lab"
      notToScale
      srDescription="Comparison between passive rereading with highlighted notes and active self-quizzing where struggling with an illustrative guess activates related knowledge before wiring in the correction."
      liveAnnouncement={statusText}
      whatToNotice="Seeing answers on an open page feels familiar, whereas struggling to retrieve—even guessing wrong first—primes memory pathways to wire in the correction."
      isPlaying={playback.isPlaying}
      progress={playback.progress}
      onTogglePlay={() => {
        setManualStep(null);
        playback.togglePlay();
      }}
      onReplay={() => {
        setManualStep(null);
        playback.replay();
      }}
      controls={
        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Study method">
            <button
              type="button"
              aria-pressed={method === "reread"}
              onClick={() => handleSelectMethod("reread")}
              className={[
                "min-h-9 rounded-full border px-3.5 py-1.5 font-mono text-xs transition-colors",
                method === "reread"
                  ? "border-ink bg-ink text-bg"
                  : "border-rule-strong bg-panel text-ink hover:border-ink",
              ].join(" ")}
            >
              Mode: Reread &amp; highlight
            </button>
            <button
              type="button"
              aria-pressed={method === "quiz"}
              onClick={() => handleSelectMethod("quiz")}
              className={[
                "min-h-9 rounded-full border px-3.5 py-1.5 font-mono text-xs transition-colors",
                method === "quiz"
                  ? "border-ink bg-ink text-bg"
                  : "border-rule-strong bg-panel text-ink hover:border-ink",
              ].join(" ")}
            >
              Mode: Self-quiz (guess first)
            </button>
          </div>

          {method === "quiz" ? (
            <button
              type="button"
              onClick={advanceQuizStep}
              className="min-h-9 self-start rounded-full border border-rule-strong bg-bg px-3.5 py-1.5 font-mono text-xs text-ink transition-colors hover:border-ink"
            >
              {quizStep === 0
                ? "Try illustrative guess →"
                : quizStep === 1
                  ? "Reveal correction →"
                  : "Reset quiz card ↺"}
            </button>
          ) : null}
        </div>
      }
    >
      <svg
        viewBox="0 0 560 300"
        role="img"
        aria-label="Study card and memory pathway network comparing rereading versus active quiz retrieval"
        className="block h-auto w-full"
      >
        <rect
          x="8"
          y="8"
          width="544"
          height="284"
          rx="12"
          fill="var(--panel)"
          stroke="var(--rule)"
          strokeWidth="1"
        />

        {/* Left panel: Study page or Self-quiz card (generic illustrative example) */}
        <rect
          x="24"
          y="28"
          width="240"
          height="244"
          rx="10"
          fill="var(--bg)"
          stroke="var(--rule-strong)"
          strokeWidth="1.5"
        />

        <text
          x="40"
          y="54"
          fill="var(--muted)"
          fontSize="11.5"
          style={{ fontFamily: "var(--font-mono)", letterSpacing: "0.06em" }}
        >
          {method === "reread" ? "OPEN TEXTBOOK PAGE" : "ILLUSTRATIVE SELF-QUIZ CARD"}
        </text>

        {method === "reread" ? (
          <g>
            <text
              x="40"
              y="82"
              fill="var(--ink)"
              fontSize="15"
              fontWeight="600"
              style={{ fontFamily: "var(--font-sans)" }}
            >
              Sample Note: Surgical Knot
            </text>
            <rect
              x="38"
              y="98"
              width="208"
              height="24"
              rx="4"
              fill="color-mix(in oklab, #e0b422 36%, var(--panel))"
            />
            <text
              x="44"
              y="114"
              fill="var(--ink)"
              fontSize="12.5"
              style={{ fontFamily: "var(--font-sans)" }}
            >
              Highlighted: Loop thread twice first
            </text>
            <rect
              x="38"
              y="130"
              width="192"
              height="24"
              rx="4"
              fill="color-mix(in oklab, #e0b422 36%, var(--panel))"
            />
            <text
              x="44"
              y="146"
              fill="var(--ink)"
              fontSize="12.5"
              style={{ fontFamily: "var(--font-sans)" }}
            >
              Highlighted: Pull ends evenly
            </text>

            <rect
              x="40"
              y="182"
              width="208"
              height="68"
              rx="8"
              fill="var(--panel)"
              stroke="var(--rule-strong)"
              strokeDasharray="4 3"
            />
            <text
              x="52"
              y="206"
              fill="var(--ink)"
              fontSize="13"
              fontWeight="600"
              style={{ fontFamily: "var(--font-sans)" }}
            >
              Answer sits in front of you
            </text>
            <text
              x="52"
              y="226"
              fill="var(--muted)"
              fontSize="12"
              style={{ fontFamily: "var(--font-sans)" }}
            >
              Feels familiar without recall
            </text>
          </g>
        ) : (
          <g>
            <text
              x="40"
              y="82"
              fill="var(--ink)"
              fontSize="14.5"
              fontWeight="600"
              style={{ fontFamily: "var(--font-sans)" }}
            >
              Sample Prompt: First knot step?
            </text>

            {/* Step 1 / Guess box */}
            <rect
              x="40"
              y="100"
              width="208"
              height="62"
              rx="8"
              fill="var(--panel)"
              stroke={quizStep >= 1 ? "var(--ink)" : "var(--rule-strong)"}
              strokeWidth="1.4"
            />
            <text
              x="52"
              y="122"
              fill="var(--muted)"
              fontSize="11.5"
              style={{ fontFamily: "var(--font-mono)" }}
            >
              {quizStep === 0 ? "1. RECALL FROM MEMORY" : "1. ILLUSTRATIVE GUESS"}
            </text>
            <text
              x="52"
              y="144"
              fill="var(--ink)"
              fontSize="13"
              style={{ fontFamily: "var(--font-sans)" }}
            >
              {quizStep === 0
                ? " Page closed — searching..."
                : "\"Single loop?\" (Not quite)"}
            </text>

            {/* Step 2 / Correction box */}
            <rect
              x="40"
              y="176"
              width="208"
              height="74"
              rx="8"
              fill={
                quizStep === 2
                  ? "color-mix(in oklab, var(--accent-btn) 16%, var(--panel))"
                  : "var(--panel)"
              }
              stroke={quizStep === 2 ? "var(--accent-btn)" : "var(--rule-strong)"}
              strokeWidth={quizStep === 2 ? "2" : "1.2"}
            />
            <text
              x="52"
              y="198"
              fill={quizStep === 2 ? "var(--accent-ink)" : "var(--muted)"}
              fontSize="11.5"
              style={{ fontFamily: "var(--font-mono)" }}
            >
              2. CORRECTION REVEALED
            </text>
            <text
              x="52"
              y="220"
              fill="var(--ink)"
              fontSize="13"
              fontWeight="600"
              style={{ fontFamily: "var(--font-sans)" }}
            >
              {quizStep === 2 ? "Loop thread twice first" : "Hidden until you guess"}
            </text>
            <text
              x="52"
              y="238"
              fill="var(--muted)"
              fontSize="11.5"
              style={{ fontFamily: "var(--font-sans)" }}
            >
              {quizStep === 2 ? "Wires into primed pathway" : "Struggle primes related nodes"}
            </text>
          </g>
        )}

        {/* Right panel: Memory pathway network */}
        <rect
          x="284"
          y="28"
          width="252"
          height="244"
          rx="10"
          fill="var(--bg)"
          stroke="var(--rule-strong)"
          strokeWidth="1.5"
        />
        <text
          x="300"
          y="54"
          fill="var(--muted)"
          fontSize="11.5"
          style={{ fontFamily: "var(--font-mono)", letterSpacing: "0.06em" }}
        >
          MEMORY PATHWAY RESPONSE
        </text>

        {/* Pathway links */}
        {[
          { x1: 336, y1: 146, x2: 408, y2: 102 },
          { x1: 336, y1: 146, x2: 408, y2: 188 },
          { x1: 408, y1: 102, x2: 484, y2: 146 },
          { x1: 408, y1: 188, x2: 484, y2: 146 },
          { x1: 336, y1: 146, x2: 484, y2: 146 },
        ].map((edge, idx) => {
          const strong = method === "quiz" && quizStep === 2;
          const primed = method === "quiz" && quizStep === 1;
          return (
            <line
              key={idx}
              x1={edge.x1}
              y1={edge.y1}
              x2={edge.x2}
              y2={edge.y2}
              stroke={
                strong
                  ? "var(--accent-btn)"
                  : primed
                    ? "var(--ink)"
                    : "var(--rule-strong)"
              }
              strokeWidth={strong ? "3.4" : primed ? "2.1" : "1.2"}
              strokeDasharray={method === "reread" ? "4 4" : primed ? "5 3" : undefined}
            />
          );
        })}

        {/* Nodes: Cue, Related 1, Related 2, Target Answer */}
        {[
          { cx: 336, cy: 146, label: "Prompt" },
          { cx: 408, cy: 102, label: "Related" },
          { cx: 408, cy: 188, label: "Related" },
          { cx: 484, cy: 146, label: "Target" },
        ].map((node, idx) => {
          const isActive =
            method === "quiz" &&
            (idx === 0 || (quizStep >= 1 && idx <= 2) || (quizStep === 2 && idx === 3));
          return (
            <g key={idx}>
              <circle
                cx={node.cx}
                cy={node.cy}
                r={isActive ? "16" : "13"}
                fill={
                  method === "quiz" && quizStep === 2 && idx === 3
                    ? "var(--accent-btn)"
                    : isActive
                      ? "color-mix(in oklab, var(--accent-btn) 24%, var(--panel))"
                      : "var(--panel)"
                }
                stroke={isActive ? "var(--ink)" : "var(--muted)"}
                strokeWidth={isActive ? "2" : "1.3"}
              />
              <text
                x={node.cx}
                y={node.cy + 32}
                textAnchor="middle"
                fill="var(--ink)"
                fontSize="11.5"
                style={{ fontFamily: "var(--font-mono)" }}
              >
                {node.label}
              </text>
            </g>
          );
        })}

        <text
          x="300"
          y="244"
          fill="var(--ink)"
          fontSize="13"
          fontWeight="600"
          style={{ fontFamily: "var(--font-sans)" }}
        >
          {method === "reread"
            ? "False sense of mastery"
            : quizStep === 0
              ? "Active retrieval started"
              : quizStep === 1
                ? "Related knowledge activated"
                : "Pathway updated & strengthened"}
        </text>
      </svg>
    </VisualFrame>
  );
}

const BLOCKED_CARDS = ["A", "A", "A", "B", "B", "B", "C", "C", "C"] as const;
const INTERLEAVED_PERMUTATIONS = [
  ["A", "B", "C", "B", "C", "A", "C", "A", "B"],
  ["B", "A", "C", "A", "C", "B", "C", "B", "A"],
  ["A", "C", "B", "C", "A", "B", "B", "C", "A"],
] as const;

function Edu01Scene3({ passageCode, scene, totalScenes, accentColor }: SceneVisualRendererProps) {
  const playback = useScenePlayback({ durationMs: 5400 });
  const [interleaved, setInterleaved] = useState(false);
  const [shuffleIdx, setShuffleIdx] = useState(0);

  const cards = interleaved
    ? INTERLEAVED_PERMUTATIONS[shuffleIdx % INTERLEAVED_PERMUTATIONS.length]
    : BLOCKED_CARDS;

  const activeCardIndex = Math.min(8, Math.floor(playback.progress * 9));

  const countSwitches = (seq: readonly string[]) => {
    let switches = 0;
    for (let i = 1; i < seq.length; i += 1) {
      if (seq[i] !== seq[i - 1]) switches += 1;
    }
    return switches;
  };

  const switches = countSwitches(cards);

  return (
    <VisualFrame
      passageCode={passageCode}
      scene={scene}
      totalScenes={totalScenes}
      accentColor={accentColor}
      stageLabel="Memory lab"
      notToScale
      srDescription="Nine study cards for topics A, B, and C arranged either in one-topic blocks or mixed via interleaving so every card switch prompts fresh retrieval and contrast."
      liveAnnouncement={
        interleaved
          ? `Interleaved order: ${cards.join(", ")}. ${switches} topic switches across 9 cards.`
          : `Blocked order: ${cards.join(", ")}. ${switches} topic switches across 9 cards.`
      }
      whatToNotice="Interleaving mixes multiple topics so each switch makes you briefly forget, retrieve again, and tell similar concepts apart."
      isPlaying={playback.isPlaying}
      progress={playback.progress}
      onTogglePlay={playback.togglePlay}
      onReplay={playback.replay}
      controls={
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Practice deck order">
          <button
            type="button"
            aria-pressed={!interleaved}
            onClick={() => {
              setInterleaved(false);
              playback.setManualProgress(0);
            }}
            className={[
              "min-h-9 rounded-full border px-3.5 py-1.5 font-mono text-xs transition-colors",
              !interleaved
                ? "border-ink bg-ink text-bg"
                : "border-rule-strong bg-panel text-ink hover:border-ink",
            ].join(" ")}
          >
            Blocked (one topic at a time)
          </button>
          <button
            type="button"
            aria-pressed={interleaved}
            onClick={() => {
              setInterleaved(true);
              playback.setManualProgress(0);
            }}
            className={[
              "min-h-9 rounded-full border px-3.5 py-1.5 font-mono text-xs transition-colors",
              interleaved
                ? "border-ink bg-ink text-bg"
                : "border-rule-strong bg-panel text-ink hover:border-ink",
            ].join(" ")}
          >
            Interleaved (mixed topics)
          </button>
          <button
            type="button"
            onClick={() => {
              setInterleaved(true);
              setShuffleIdx((idx) => idx + 1);
              playback.setManualProgress(0);
            }}
            className="min-h-9 rounded-full border border-rule-strong bg-bg px-3.5 py-1.5 font-mono text-xs text-ink transition-colors hover:border-ink"
          >
            Shuffle mix ↻
          </button>
        </div>
      }
    >
      <svg
        viewBox="0 0 560 280"
        role="img"
        aria-label="Practice queue of nine topic cards comparing blocked practice with interleaved topic switching"
        className="block h-auto w-full"
      >
        <rect
          x="8"
          y="8"
          width="544"
          height="264"
          rx="12"
          fill="var(--panel)"
          stroke="var(--rule)"
          strokeWidth="1"
        />

        <text
          x="26"
          y="36"
          fill="var(--muted)"
          fontSize="11.5"
          style={{ fontFamily: "var(--font-mono)", letterSpacing: "0.06em" }}
        >
          {interleaved ? "INTERLEAVING · MIXING TOPICS A, B, C" : "BLOCKED DRILL · ONE TOPIC AT A TIME"}
        </text>
        <text
          x="26"
          y="58"
          fill="var(--ink)"
          fontSize="17"
          style={{ fontFamily: "var(--font-serif)" }}
        >
          {interleaved
            ? "Every switch forces fresh retrieval & sharpens contrast"
            : "Repeating one topic feels smooth without testing contrast"}
        </text>

        {/* 9 cards across queue */}
        {cards.map((topic, idx) => {
          const x = 26 + idx * 57;
          const y = 92;
          const isCurrent = (playback.isPlaying || playback.progress > 0) && idx === activeCardIndex;
          const switchedFromPrev = idx > 0 && cards[idx - 1] !== topic;

          const fillTone =
            topic === "A"
              ? "color-mix(in oklab, var(--accent-btn) 20%, var(--bg))"
              : topic === "B"
                ? "color-mix(in oklab, #2c6e9b 22%, var(--bg))"
                : "color-mix(in oklab, #3b7a57 22%, var(--bg))";

          return (
            <g key={idx}>
              {idx > 0 && (
                <text
                  x={x - 5}
                  y={y - 10}
                  textAnchor="middle"
                  fill={switchedFromPrev ? "var(--accent-ink)" : "var(--muted)"}
                  fontSize="11"
                  fontWeight={switchedFromPrev ? "700" : "400"}
                  style={{ fontFamily: "var(--font-mono)" }}
                >
                  {switchedFromPrev ? "⇄" : "="}
                </text>
              )}

              <rect
                x={x}
                y={isCurrent ? y - 6 : y}
                width="48"
                height="82"
                rx="8"
                fill={fillTone}
                stroke={isCurrent ? "var(--accent-btn)" : "var(--ink)"}
                strokeWidth={isCurrent ? "2.6" : "1.4"}
              />
              <text
                x={x + 24}
                y={(isCurrent ? y - 6 : y) + 34}
                textAnchor="middle"
                fill="var(--ink)"
                fontSize="19"
                fontWeight="700"
                style={{ fontFamily: "var(--font-mono)" }}
              >
                {topic}
              </text>
              <text
                x={x + 24}
                y={(isCurrent ? y - 6 : y) + 56}
                textAnchor="middle"
                fill="var(--muted)"
                fontSize="10.5"
                style={{ fontFamily: "var(--font-mono)" }}
              >
                #{idx + 1}
              </text>
            </g>
          );
        })}

        {/* Summary comparison strip */}
        <rect
          x="26"
          y="204"
          width="508"
          height="48"
          rx="10"
          fill="var(--bg)"
          stroke="var(--rule-strong)"
          strokeWidth="1.2"
        />
        <text
          x="42"
          y="225"
          fill="var(--ink)"
          fontSize="13"
          fontWeight="600"
          style={{ fontFamily: "var(--font-sans)" }}
        >
          Topic switches across 9 problems: {switches}
        </text>
        <text
          x="42"
          y="243"
          fill="var(--muted)"
          fontSize="12"
          style={{ fontFamily: "var(--font-sans)" }}
        >
          {interleaved
            ? "⇄ Brief forgetting between topics forces reload + highlights differences"
            : "= Only 2 switches; consecutive drills repeat the same pattern"}
        </text>
      </svg>
    </VisualFrame>
  );
}

type WeekSlot = 1 | 2 | 3 | 4;

function Edu01Scene4({ passageCode, scene, totalScenes, accentColor }: SceneVisualRendererProps) {
  const playback = useScenePlayback({ durationMs: 5600 });
  // Each of the 4 surgical practice blocks sits in Week 1..4; Cramming = [1, 1, 1, 1], Spaced = [1, 2, 3, 4]
  const [blockWeeks, setBlockWeeks] = useState<[WeekSlot, WeekSlot, WeekSlot, WeekSlot]>([
    1, 1, 1, 1,
  ]);
  const [selectedBlock, setSelectedBlock] = useState<number>(0);
  const [draggingBlock, setDraggingBlock] = useState<number | null>(null);

  const uniqueWeeks = new Set(blockWeeks).size;
  const isFullySpaced = uniqueWeeks === 4;

  const moveBlockToWeek = (blockIdx: number, week: WeekSlot) => {
    setBlockWeeks((prev) => {
      const next: [WeekSlot, WeekSlot, WeekSlot, WeekSlot] = [...prev];
      next[blockIdx] = week;
      return next;
    });
    playback.setManualProgress(0);
  };

  const handleSvgPointerUp = (clientX: number, rect: DOMRect) => {
    if (draggingBlock === null || rect.width <= 0) return;
    const relX = (clientX - rect.left) / rect.width;
    const targetWeek: WeekSlot =
      relX < 0.27 ? 1 : relX < 0.5 ? 2 : relX < 0.73 ? 3 : 4;
    moveBlockToWeek(draggingBlock, targetWeek);
    setSelectedBlock(draggingBlock);
    setDraggingBlock(null);
  };

  const retentionLevel =
    uniqueWeeks === 4 ? "Strong a month later" : uniqueWeeks >= 2 ? "Partial spacing" : "Fades quickly after cramming";

  return (
    <VisualFrame
      passageCode={passageCode}
      scene={scene}
      totalScenes={totalScenes}
      accentColor={accentColor}
      stageLabel="Memory lab"
      notToScale
      srDescription="Four surgical training blocks representing the same total practice hours. Move blocks from one single day across four weeks with sleep intervals between weeks."
      liveAnnouncement={`Block ${selectedBlock + 1} placed in ${
        uniqueWeeks === 1 && blockWeeks[selectedBlock] === 1
          ? "Single Day (Week 1)"
          : `Week ${blockWeeks[selectedBlock]}`
      }. Active weeks used: ${uniqueWeeks} of 4. Retention: ${retentionLevel}.`}
      whatToNotice="The winning surgical trainees used the exact same total hours—just spread across four weeks instead of one single day, with sleep locking the skill in."
      isPlaying={playback.isPlaying}
      progress={playback.progress}
      onTogglePlay={playback.togglePlay}
      onReplay={playback.replay}
      controls={
        <div className="flex flex-col gap-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              aria-pressed={uniqueWeeks === 1}
              onClick={() => {
                setBlockWeeks([1, 1, 1, 1]);
                playback.setManualProgress(0);
              }}
              className={[
                "min-h-9 rounded-full border px-3.5 py-1.5 font-mono text-xs transition-colors",
                uniqueWeeks === 1
                  ? "border-ink bg-ink text-bg"
                  : "border-rule-strong bg-panel text-ink hover:border-ink",
              ].join(" ")}
            >
              Cram: All 4 blocks in 1 day
            </button>
            <button
              type="button"
              aria-pressed={isFullySpaced}
              onClick={() => {
                setBlockWeeks([1, 2, 3, 4]);
                playback.setManualProgress(0);
              }}
              className={[
                "min-h-9 rounded-full border px-3.5 py-1.5 font-mono text-xs transition-colors",
                isFullySpaced
                  ? "border-ink bg-ink text-bg"
                  : "border-rule-strong bg-panel text-ink hover:border-ink",
              ].join(" ")}
            >
              Space across 4 weeks
            </button>
          </div>

          {/* Keyboard & button controls for individual block placement */}
          <div className="flex flex-wrap items-center gap-2 rounded-lg border hairline bg-bg/60 px-3 py-2">
            <span className="label">Move block (drag in diagram or use buttons):</span>
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Select practice block">
              {[0, 1, 2, 3].map((bIdx) => (
                <button
                  key={bIdx}
                  type="button"
                  aria-pressed={selectedBlock === bIdx}
                  onClick={() => setSelectedBlock(bIdx)}
                  onKeyDown={(e) => {
                    if (e.key === "ArrowRight") {
                      e.preventDefault();
                      const nextW = Math.min(4, blockWeeks[bIdx] + 1) as WeekSlot;
                      moveBlockToWeek(bIdx, nextW);
                    } else if (e.key === "ArrowLeft") {
                      e.preventDefault();
                      const prevW = Math.max(1, blockWeeks[bIdx] - 1) as WeekSlot;
                      moveBlockToWeek(bIdx, prevW);
                    }
                  }}
                  className={[
                    "min-h-8 rounded-md border px-2.5 py-1 font-mono text-xs",
                    selectedBlock === bIdx
                      ? "border-ink bg-ink text-bg"
                      : "border-rule-strong bg-panel text-ink hover:border-ink",
                  ].join(" ")}
                >
                  Block {bIdx + 1} (W{blockWeeks[bIdx]})
                </button>
              ))}
            </div>

            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Assign selected block to week">
              {([1, 2, 3, 4] as const).map((w) => (
                <button
                  key={w}
                  type="button"
                  aria-pressed={blockWeeks[selectedBlock] === w}
                  onClick={() => moveBlockToWeek(selectedBlock, w)}
                  className={[
                    "min-h-8 rounded-md border px-2.5 py-1 font-mono text-xs",
                    blockWeeks[selectedBlock] === w
                      ? "border-accent bg-accent text-on-accent"
                      : "border-rule-strong bg-panel text-ink hover:border-ink",
                  ].join(" ")}
                >
                  → Week {w}
                </button>
              ))}
            </div>
          </div>
        </div>
      }
    >
      <svg
        viewBox="0 0 560 300"
        role="img"
        aria-label="Four-week schedule board showing four practice blocks either crammed into one single day or spread across four weeks with sleep intervals"
        className="block h-auto w-full select-none touch-none"
        onPointerUp={(e) => handleSvgPointerUp(e.clientX, e.currentTarget.getBoundingClientRect())}
        onPointerLeave={() => setDraggingBlock(null)}
      >
        <rect
          x="8"
          y="8"
          width="544"
          height="284"
          rx="12"
          fill="var(--panel)"
          stroke="var(--rule)"
          strokeWidth="1"
        />

        <text
          x="24"
          y="34"
          fill="var(--muted)"
          fontSize="11.5"
          style={{ fontFamily: "var(--font-mono)", letterSpacing: "0.06em" }}
        >
          SAME TOTAL PRACTICE TIME · DRAG OR MOVE BLOCKS ACROSS 4 WEEKS
        </text>

        {/* 4 Week columns */}
        {([1, 2, 3, 4] as const).map((week) => {
          const colX = 24 + (week - 1) * 130;
          const blocksHere = blockWeeks
            .map((w, idx) => ({ w, idx }))
            .filter((item) => item.w === week);
          const timelineActive =
            (playback.isPlaying || playback.progress > 0) &&
            Math.min(4, Math.floor(playback.progress * 4) + 1) >= week;

          return (
            <g key={week}>
              <rect
                x={colX}
                y="50"
                width="118"
                height="168"
                rx="10"
                fill="var(--bg)"
                stroke={timelineActive && blocksHere.length > 0 ? "var(--accent-btn)" : "var(--rule-strong)"}
                strokeWidth={timelineActive && blocksHere.length > 0 ? "2.2" : "1.3"}
              />
              <text
                x={colX + 59}
                y="72"
                textAnchor="middle"
                fill="var(--ink)"
                fontSize="13.5"
                fontWeight="600"
                style={{ fontFamily: "var(--font-sans)" }}
              >
                {week === 1 && uniqueWeeks === 1 ? "1 Single Day" : `Week ${week}`}
              </text>

              {blocksHere.map((item, stackPos) => {
                const blockY = 182 - stackPos * 28;
                const isSelected = selectedBlock === item.idx;
                const isDragging = draggingBlock === item.idx;
                return (
                  <g
                    key={item.idx}
                    style={{ cursor: "grab" }}
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      setSelectedBlock(item.idx);
                      setDraggingBlock(item.idx);
                    }}
                  >
                    <rect
                      x={colX + 10}
                      y={blockY}
                      width="98"
                      height="24"
                      rx="6"
                      fill={
                        isFullySpaced
                          ? "color-mix(in oklab, var(--accent-btn) 24%, var(--panel))"
                          : "color-mix(in oklab, var(--ink) 14%, var(--panel))"
                      }
                      stroke={isSelected || isDragging ? "var(--accent-btn)" : "var(--ink)"}
                      strokeWidth={isSelected || isDragging ? "2.2" : "1.3"}
                    />
                    <text
                      x={colX + 59}
                      y={blockY + 16}
                      textAnchor="middle"
                      fill="var(--ink)"
                      fontSize="11.5"
                      fontWeight="600"
                      style={{ fontFamily: "var(--font-mono)" }}
                    >
                      Practice #{item.idx + 1}
                    </text>
                  </g>
                );
              })}

              {/* Offline sleep bridge between weeks */}
              {week < 4 && (
                <text
                  x={colX + 124}
                  y="138"
                  textAnchor="middle"
                  fill={uniqueWeeks > 1 ? "var(--accent-ink)" : "var(--muted)"}
                  fontSize="12"
                  style={{ fontFamily: "var(--font-mono)" }}
                >
                  ☾
                </text>
              )}
            </g>
          );
        })}

        {/* Outcome bar */}
        <rect
          x="24"
          y="232"
          width="512"
          height="46"
          rx="10"
          fill={
            isFullySpaced
              ? "color-mix(in oklab, var(--accent-btn) 16%, var(--bg))"
              : "var(--bg)"
          }
          stroke={isFullySpaced ? "var(--accent-btn)" : "var(--rule-strong)"}
          strokeWidth="1.5"
        />
        <text
          x="40"
          y="253"
          fill="var(--ink)"
          fontSize="13.5"
          fontWeight="600"
          style={{ fontFamily: "var(--font-sans)" }}
        >
          {isFullySpaced
            ? "Spaced across 4 weeks: sleeping brain locks surgical skill in"
            : uniqueWeeks === 1
              ? "Crammed into 1 single day: facts stay fresh only briefly"
              : `${uniqueWeeks} of 4 weeks used: spread remaining blocks so every week gets sleep recovery`}
        </text>
        <text
          x="40"
          y="270"
          fill="var(--muted)"
          fontSize="11.5"
          style={{ fontFamily: "var(--font-mono)" }}
        >
          ☾ = Offline sleep time between sessions
        </text>
      </svg>
    </VisualFrame>
  );
}

export const EDU01Visual = createLessonVisual({
  1: Edu01Scene1,
  2: Edu01Scene2,
  3: Edu01Scene3,
  4: Edu01Scene4,
});

export default EDU01Visual;
