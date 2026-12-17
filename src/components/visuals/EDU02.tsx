"use client";

import { useState } from "react";
import { VisualFrame } from "./VisualFrame";
import { createLessonVisual } from "./registry";
import type { SceneVisualRendererProps } from "./types";
import { useScenePlayback } from "./useScenePlayback";

export const EDU02_SCENES = [1, 2, 3, 4] as const;

const CHILD_COMBINATIONS = [
  { subject: "Young birds", verb: "invent", object: "bright songs" },
  { subject: "Sleepy cats", verb: "chase", object: "paper clouds" },
  { subject: "Little painters", verb: "build", object: "quiet castles" },
  { subject: "Curious voices", verb: "weave", object: "brand-new tales" },
] as const;

function Edu02Scene1({ passageCode, scene, totalScenes, accentColor }: SceneVisualRendererProps) {
  const playback = useScenePlayback({ durationMs: 5600 });
  const [comboIdx, setComboIdx] = useState(0);

  const displayIdx = playback.isPlaying
    ? Math.min(CHILD_COMBINATIONS.length - 1, Math.floor(playback.progress * CHILD_COMBINATIONS.length))
    : comboIdx;
  const current = CHILD_COMBINATIONS[displayIdx];
  const fullSentence = `"${current.subject} ${current.verb} ${current.object}."`;

  return (
    <VisualFrame
      passageCode={passageCode}
      scene={scene}
      totalScenes={totalScenes}
      accentColor={accentColor}
      stageLabel="Growing trees"
      notToScale
      srDescription="Word blocks recombining through core grammatical rules into brand-new sentences, illustrating Noam Chomsky's early 1950s Universal Grammar proposal."
      liveAnnouncement={`New sentence formed: ${fullSentence}`}
      whatToNotice="With shared core grammatical rules, young children recombine familiar words into brand-new sentences they have never heard before."
      isPlaying={playback.isPlaying}
      progress={playback.progress}
      onTogglePlay={playback.togglePlay}
      onReplay={playback.replay}
      controls={
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setComboIdx((i) => (i + 1) % CHILD_COMBINATIONS.length);
              playback.setManualProgress(0);
            }}
            className="min-h-9 rounded-full border border-ink bg-ink px-4 py-1.5 font-mono text-xs text-bg transition-opacity hover:opacity-90"
          >
            Recombine into a new sentence ↻
          </button>
          <span className="label">Combination {displayIdx + 1} of {CHILD_COMBINATIONS.length}</span>
        </div>
      }
    >
      <svg
        viewBox="0 0 560 290"
        role="img"
        aria-label="Tree diagram combining familiar word blocks through grammatical rules into a brand-new sentence"
        className="block h-auto w-full"
      >
        <rect
          x="8"
          y="8"
          width="544"
          height="274"
          rx="12"
          fill="var(--panel)"
          stroke="var(--rule)"
          strokeWidth="1"
        />

        <text
          x="26"
          y="34"
          fill="var(--muted)"
          fontSize="11.5"
          style={{ fontFamily: "var(--font-mono)", letterSpacing: "0.06em" }}
        >
          EARLY 1950s · CHOMSKY&apos;S UNIVERSAL GRAMMAR PROPOSAL
        </text>

        {/* Three familiar word seeds at bottom */}
        {[
          { x: 42, w: 146, role: "Who / What", text: current.subject },
          { x: 207, w: 146, role: "Action", text: current.verb },
          { x: 372, w: 146, role: "Detail", text: current.object },
        ].map((slot, idx) => (
          <g key={idx}>
            <line
              x1={slot.x + slot.w / 2}
              y1="202"
              x2="280"
              y2="136"
              stroke="var(--accent-btn)"
              strokeWidth="2"
            />
            <rect
              x={slot.x}
              y="202"
              width={slot.w}
              height="56"
              rx="9"
              fill="var(--bg)"
              stroke="var(--ink)"
              strokeWidth="1.5"
            />
            <text
              x={slot.x + slot.w / 2}
              y="222"
              textAnchor="middle"
              fill="var(--muted)"
              fontSize="10.5"
              style={{ fontFamily: "var(--font-mono)" }}
            >
              {slot.role.toUpperCase()}
            </text>
            <text
              x={slot.x + slot.w / 2}
              y="244"
              textAnchor="middle"
              fill="var(--ink)"
              fontSize="14"
              fontWeight="600"
              style={{ fontFamily: "var(--font-sans)" }}
            >
              {slot.text}
            </text>
          </g>
        ))}

        {/* Core grammatical rule trunk */}
        <line x1="280" y1="136" x2="280" y2="98" stroke="var(--ink)" strokeWidth="2.4" />
        <rect
          x="166"
          y="114"
          width="228"
          height="34"
          rx="17"
          fill="color-mix(in oklab, var(--accent-btn) 18%, var(--panel))"
          stroke="var(--accent-btn)"
          strokeWidth="1.8"
        />
        <text
          x="280"
          y="135"
          textAnchor="middle"
          fill="var(--ink)"
          fontSize="12"
          fontWeight="600"
          style={{ fontFamily: "var(--font-mono)" }}
        >
          Core grammatical rules
        </text>

        {/* Brand-new sentence canopy */}
        <rect
          x="56"
          y="48"
          width="448"
          height="50"
          rx="10"
          fill="var(--bg)"
          stroke="var(--ink)"
          strokeWidth="1.8"
        />
        <text
          x="280"
          y="67"
          textAnchor="middle"
          fill="var(--muted)"
          fontSize="10.5"
          style={{ fontFamily: "var(--font-mono)" }}
        >
          BRAND-NEW SENTENCE
        </text>
        <text
          x="280"
          y="88"
          textAnchor="middle"
          fill="var(--ink)"
          fontSize="17"
          style={{ fontFamily: "var(--font-serif)" }}
        >
          {fullSentence}
        </text>
      </svg>
    </VisualFrame>
  );
}

function Edu02Scene2({ passageCode, scene, totalScenes, accentColor }: SceneVisualRendererProps) {
  const playback = useScenePlayback({ durationMs: 5200 });
  const [subjectSpoken, setSubjectSpoken] = useState(true);

  const growLevel =
    playback.isPlaying || playback.progress > 0
      ? playback.progress < 0.33
        ? 1
        : playback.progress < 0.67
          ? 2
          : 3
      : 3;

  return (
    <VisualFrame
      passageCode={passageCode}
      scene={scene}
      totalScenes={totalScenes}
      accentColor={accentColor}
      stageLabel="Growing trees"
      notToScale
      srDescription="Branching syntax tree showing Chomsky's 1980s principles and parameters: every sentence keeps a subject branch in principle, while a parameter switch toggles whether speakers state that subject aloud."
      liveAnnouncement={
        subjectSpoken
          ? "Parameter set to Subject stated aloud: the subject branch is spoken."
          : "Parameter set to Subject unspoken: the subject branch still exists in the tree, even when left unspoken."
      }
      whatToNotice="In the 1980s principles-and-parameters revision, a shared principle requires a subject while languages vary on whether speakers must state it aloud."
      isPlaying={playback.isPlaying}
      progress={playback.progress}
      onTogglePlay={playback.togglePlay}
      onReplay={playback.replay}
      controls={
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Subject parameter setting">
          <button
            type="button"
            aria-pressed={subjectSpoken}
            onClick={() => setSubjectSpoken(true)}
            className={[
              "min-h-9 rounded-full border px-3.5 py-1.5 font-mono text-xs transition-colors",
              subjectSpoken
                ? "border-ink bg-ink text-bg"
                : "border-rule-strong bg-panel text-ink hover:border-ink",
            ].join(" ")}
          >
            Parameter: Subject stated aloud
          </button>
          <button
            type="button"
            aria-pressed={!subjectSpoken}
            onClick={() => setSubjectSpoken(false)}
            className={[
              "min-h-9 rounded-full border px-3.5 py-1.5 font-mono text-xs transition-colors",
              !subjectSpoken
                ? "border-ink bg-ink text-bg"
                : "border-rule-strong bg-panel text-ink hover:border-ink",
            ].join(" ")}
          >
            Parameter: Subject unspoken
          </button>
        </div>
      }
    >
      <svg
        viewBox="0 0 560 300"
        role="img"
        aria-label="Syntax tree branching from Sentence into Subject and Predicate with a spoken versus unspoken subject toggle"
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

        <text
          x="26"
          y="34"
          fill="var(--muted)"
          fontSize="11.5"
          style={{ fontFamily: "var(--font-mono)", letterSpacing: "0.06em" }}
        >
          1980s REVISION · SYNTAX TREE · PRINCIPLES &amp; PARAMETERS
        </text>

        {/* Root node: Sentence */}
        <rect
          x="210"
          y="48"
          width="140"
          height="36"
          rx="8"
          fill="var(--bg)"
          stroke="var(--ink)"
          strokeWidth="1.8"
        />
        <text
          x="280"
          y="71"
          textAnchor="middle"
          fill="var(--ink)"
          fontSize="14"
          fontWeight="600"
          style={{ fontFamily: "var(--font-sans)" }}
        >
          Sentence
        </text>

        {/* Level 2 branches */}
        {growLevel >= 2 && (
          <g>
            <line x1="255" y1="84" x2="155" y2="132" stroke="var(--ink)" strokeWidth="2" />
            <line x1="305" y1="84" x2="405" y2="132" stroke="var(--ink)" strokeWidth="2" />

            {/* Subject branch (shared principle) */}
            <rect
              x="68"
              y="132"
              width="174"
              height="44"
              rx="8"
              fill="color-mix(in oklab, var(--accent-btn) 18%, var(--panel))"
              stroke="var(--accent-btn)"
              strokeWidth="2"
            />
            <text
              x="155"
              y="151"
              textAnchor="middle"
              fill="var(--ink)"
              fontSize="13.5"
              fontWeight="600"
              style={{ fontFamily: "var(--font-sans)" }}
            >
              Subject (Principle)
            </text>
            <text
              x="155"
              y="168"
              textAnchor="middle"
              fill="var(--muted)"
              fontSize="10.5"
              style={{ fontFamily: "var(--font-mono)" }}
            >
              Always present in structure
            </text>

            {/* Predicate branch */}
            <rect
              x="318"
              y="132"
              width="174"
              height="44"
              rx="8"
              fill="var(--bg)"
              stroke="var(--ink)"
              strokeWidth="1.6"
            />
            <text
              x="405"
              y="151"
              textAnchor="middle"
              fill="var(--ink)"
              fontSize="13.5"
              fontWeight="600"
              style={{ fontFamily: "var(--font-sans)" }}
            >
              Action / Predicate
            </text>
            <text
              x="405"
              y="168"
              textAnchor="middle"
              fill="var(--muted)"
              fontSize="10.5"
              style={{ fontFamily: "var(--font-mono)" }}
            >
              Verb phrase
            </text>
          </g>
        )}

        {/* Level 3 leaves: Parameter variation */}
        {growLevel >= 3 && (
          <g>
            <line
              x1="155"
              y1="176"
              x2="155"
              y2="210"
              stroke={subjectSpoken ? "var(--accent-btn)" : "var(--muted)"}
              strokeWidth="2"
              strokeDasharray={subjectSpoken ? undefined : "4 3"}
            />
            <line x1="405" y1="176" x2="405" y2="210" stroke="var(--ink)" strokeWidth="2" />

            <rect
              x="54"
              y="210"
              width="202"
              height="56"
              rx="8"
              fill="var(--bg)"
              stroke={subjectSpoken ? "var(--accent-btn)" : "var(--rule-strong)"}
              strokeWidth={subjectSpoken ? "2" : "1.6"}
              strokeDasharray={subjectSpoken ? undefined : "5 3"}
            />
            <text
              x="155"
              y="231"
              textAnchor="middle"
              fill="var(--accent-ink)"
              fontSize="11"
              style={{ fontFamily: "var(--font-mono)" }}
            >
              {subjectSpoken ? "PARAMETER: STATED ALOUD" : "PARAMETER: UNSPOKEN"}
            </text>
            <text
              x="155"
              y="251"
              textAnchor="middle"
              fill="var(--ink)"
              fontSize="14"
              fontWeight="600"
              style={{ fontFamily: "var(--font-sans)" }}
            >
              {subjectSpoken ? "\"They\"" : "(Unspoken subject)"}
            </text>

            <rect
              x="318"
              y="210"
              width="174"
              height="56"
              rx="8"
              fill="var(--bg)"
              stroke="var(--ink)"
              strokeWidth="1.6"
            />
            <text
              x="405"
              y="231"
              textAnchor="middle"
              fill="var(--muted)"
              fontSize="11"
              style={{ fontFamily: "var(--font-mono)" }}
            >
              SPOKEN PHRASE
            </text>
            <text
              x="405"
              y="251"
              textAnchor="middle"
              fill="var(--ink)"
              fontSize="14"
              fontWeight="600"
              style={{ fontFamily: "var(--font-sans)" }}
            >
              &ldquo;arrive early&rdquo;
            </text>
          </g>
        )}
      </svg>
    </VisualFrame>
  );
}

type RecursionView = 1 | 2 | 3 | "piraha";

function Edu02Scene3({ passageCode, scene, totalScenes, accentColor }: SceneVisualRendererProps) {
  const playback = useScenePlayback({ durationMs: 6000 });
  const [manualView, setManualView] = useState<RecursionView | null>(2);

  const autoView: RecursionView =
    playback.progress < 0.25
      ? 1
      : playback.progress < 0.52
        ? 2
        : playback.progress < 0.78
          ? 3
          : "piraha";
  const view: RecursionView = playback.isPlaying ? autoView : (manualView ?? autoView);

  return (
    <VisualFrame
      passageCode={passageCode}
      scene={scene}
      totalScenes={totalScenes}
      accentColor={accentColor}
      stageLabel="Growing trees"
      notToScale
      srDescription="Nested phrase boxes illustrating Chomsky's early 2000s recursion proposal—a story inside a story—contrasted with the 2005 report challenging recursion in the Amazonian language Pirahã."
      liveAnnouncement={
        view === "piraha"
          ? "2005 Pirahã report view: linguists reported Pirahã appeared to lack recursive nesting—presented as an active challenge to universal recursion."
          : `Recursive nesting depth: ${view} ${view === 1 ? "layer" : "nested layers"}.`
      }
      whatToNotice="Recursion nests one phrase or sentence inside another like boxes; a 2005 report on Amazonian Pirahã challenged whether every language uses it."
      isPlaying={playback.isPlaying}
      progress={playback.progress}
      onTogglePlay={() => {
        setManualView(null);
        playback.togglePlay();
      }}
      onReplay={() => {
        setManualView(null);
        playback.replay();
      }}
      controls={
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Phrase nesting mode">
          {([1, 2, 3] as const).map((depth) => (
            <button
              key={depth}
              type="button"
              aria-pressed={view === depth}
              onClick={() => {
                setManualView(depth);
                playback.setManualProgress(depth === 1 ? 0.1 : depth === 2 ? 0.38 : 0.65);
              }}
              className={[
                "min-h-9 rounded-full border px-3.5 py-1.5 font-mono text-xs transition-colors",
                view === depth
                  ? "border-ink bg-ink text-bg"
                  : "border-rule-strong bg-panel text-ink hover:border-ink",
              ].join(" ")}
            >
              Nest {depth} {depth === 1 ? "box" : "boxes"}
            </button>
          ))}
          <button
            type="button"
            aria-pressed={view === "piraha"}
            onClick={() => {
              setManualView("piraha");
              playback.setManualProgress(0.9);
            }}
            className={[
              "min-h-9 rounded-full border px-3.5 py-1.5 font-mono text-xs transition-colors",
              view === "piraha"
                ? "border-accent bg-accent text-on-accent"
                : "border-rule-strong bg-panel text-ink hover:border-ink",
            ].join(" ")}
          >
            2005 Pirahã report (challenge)
          </button>
        </div>
      }
    >
      <svg
        viewBox="0 0 560 295"
        role="img"
        aria-label="Nested boxes showing recursion versus separate side-by-side sentences in the 2005 Pirahã report"
        className="block h-auto w-full"
      >
        <rect
          x="8"
          y="8"
          width="544"
          height="279"
          rx="12"
          fill="var(--panel)"
          stroke="var(--rule)"
          strokeWidth="1"
        />

        {view !== "piraha" ? (
          <g>
            <text
              x="26"
              y="34"
              fill="var(--muted)"
              fontSize="11.5"
              style={{ fontFamily: "var(--font-mono)", letterSpacing: "0.06em" }}
            >
              EARLY 2000s · RECURSION · A STORY INSIDE A STORY
            </text>

            {/* Outer box (Level 1) */}
            <rect
              x="28"
              y="52"
              width="504"
              height="214"
              rx="12"
              fill="var(--bg)"
              stroke="var(--ink)"
              strokeWidth="1.8"
            />
            <text
              x="46"
              y="77"
              fill="var(--ink)"
              fontSize="14"
              fontWeight="600"
              style={{ fontFamily: "var(--font-sans)" }}
            >
              Outer sentence: &ldquo;She told a story...&rdquo;
            </text>

            {/* Middle nested box (Level 2) */}
            {view >= 2 && (
              <g>
                <rect
                  x="58"
                  y="94"
                  width="444"
                  height="152"
                  rx="10"
                  fill="color-mix(in oklab, var(--accent-btn) 14%, var(--panel))"
                  stroke="var(--accent-btn)"
                  strokeWidth="1.8"
                />
                <text
                  x="76"
                  y="119"
                  fill="var(--ink)"
                  fontSize="13.5"
                  fontWeight="600"
                  style={{ fontFamily: "var(--font-sans)" }}
                >
                  Nested phrase: &ldquo;[ ...that held another story... ]&rdquo;
                </text>
              </g>
            )}

            {/* Inner nested box (Level 3) */}
            {view >= 3 && (
              <g>
                <rect
                  x="92"
                  y="136"
                  width="376"
                  height="90"
                  rx="8"
                  fill="var(--panel)"
                  stroke="var(--ink)"
                  strokeWidth="1.8"
                />
                <text
                  x="110"
                  y="165"
                  fill="var(--ink)"
                  fontSize="13.5"
                  fontWeight="600"
                  style={{ fontFamily: "var(--font-sans)" }}
                >
                  Inner phrase: &ldquo;[ [ ...inside that story. ] ]&rdquo;
                </text>
                <text
                  x="110"
                  y="190"
                  fill="var(--muted)"
                  fontSize="12"
                  style={{ fontFamily: "var(--font-mono)" }}
                >
                  One structure nested inside another
                </text>
              </g>
            )}
          </g>
        ) : (
          <g>
            <text
              x="26"
              y="34"
              fill="var(--accent-ink)"
              fontSize="11.5"
              style={{ fontFamily: "var(--font-mono)", letterSpacing: "0.06em" }}
            >
              2005 FIELD REPORT · AMAZONIAN PIRAHÃ CHALLENGE
            </text>
            <text
              x="26"
              y="58"
              fill="var(--ink)"
              fontSize="16.5"
              style={{ fontFamily: "var(--font-serif)" }}
            >
              Reported as appearing to contain no recursive structures
            </text>

            {/* Two separate non-nested boxes side by side */}
            <rect
              x="32"
              y="84"
              width="230"
              height="112"
              rx="10"
              fill="var(--bg)"
              stroke="var(--ink)"
              strokeWidth="1.6"
            />
            <text
              x="147"
              y="126"
              textAnchor="middle"
              fill="var(--ink)"
              fontSize="14"
              fontWeight="600"
              style={{ fontFamily: "var(--font-sans)" }}
            >
              Standalone statement 1
            </text>
            <text
              x="147"
              y="150"
              textAnchor="middle"
              fill="var(--muted)"
              fontSize="12"
              style={{ fontFamily: "var(--font-mono)" }}
            >
              Separate box (not nested)
            </text>

            <rect
              x="298"
              y="84"
              width="230"
              height="112"
              rx="10"
              fill="var(--bg)"
              stroke="var(--ink)"
              strokeWidth="1.6"
            />
            <text
              x="413"
              y="126"
              textAnchor="middle"
              fill="var(--ink)"
              fontSize="14"
              fontWeight="600"
              style={{ fontFamily: "var(--font-sans)" }}
            >
              Standalone statement 2
            </text>
            <text
              x="413"
              y="150"
              textAnchor="middle"
              fill="var(--muted)"
              fontSize="12"
              style={{ fontFamily: "var(--font-mono)" }}
            >
              Placed beside, not inside
            </text>

            {/* Open scientific challenge callout */}
            <rect
              x="32"
              y="214"
              width="496"
              height="50"
              rx="9"
              fill="color-mix(in oklab, var(--accent-btn) 14%, var(--bg))"
              stroke="var(--accent-btn)"
              strokeWidth="1.5"
            />
            <text
              x="48"
              y="235"
              fill="var(--ink)"
              fontSize="12.5"
              fontWeight="600"
              style={{ fontFamily: "var(--font-mono)" }}
            >
              REPORTED CHALLENGE (NOT SETTLED DOGMA)
            </text>
            <text
              x="48"
              y="253"
              fill="var(--ink)"
              fontSize="12.5"
              style={{ fontFamily: "var(--font-sans)" }}
            >
              Linguists reported Pirahã appeared to lack recursion, questioning whether one rule fits all.
            </text>
          </g>
        )}
      </svg>
    </VisualFrame>
  );
}

type TheoryFocus = "blank-slate" | "biology-debate";

function Edu02Scene4({ passageCode, scene, totalScenes, accentColor }: SceneVisualRendererProps) {
  const playback = useScenePlayback({ durationMs: 5600 });
  const [manualFocus, setManualFocus] = useState<TheoryFocus | null>("biology-debate");

  const autoFocus: TheoryFocus = playback.progress < 0.42 ? "blank-slate" : "biology-debate";
  const focus: TheoryFocus = playback.isPlaying ? autoFocus : (manualFocus ?? autoFocus);

  return (
    <VisualFrame
      passageCode={passageCode}
      scene={scene}
      totalScenes={totalScenes}
      accentColor={accentColor}
      stageLabel="Growing trees"
      notToScale
      srDescription="Side-by-side comparison of overturned blank-slate behaviorism versus gene-built brain machinery, highlighting the open scientific debate over language-specific biology versus general human thinking."
      liveAnnouncement={
        focus === "blank-slate"
          ? "Highlighting Behaviorism: the overturned belief that human minds start as blank slates."
          : "Highlighting modern biological view and open debate: genes build brain machinery, while researchers study whether that biology also powers general human thinking across thousands of newly documented languages."
      }
      whatToNotice="Chomsky overturned blank-slate behaviorism: scientists agree genes build brain machinery for language, while still debating how much of that biology powers general thinking."
      isPlaying={playback.isPlaying}
      progress={playback.progress}
      onTogglePlay={() => {
        setManualFocus(null);
        playback.togglePlay();
      }}
      onReplay={() => {
        setManualFocus(null);
        playback.replay();
      }}
      controls={
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Compare theories">
          <button
            type="button"
            aria-pressed={focus === "blank-slate"}
            onClick={() => {
              setManualFocus("blank-slate");
              playback.setManualProgress(0.2);
            }}
            className={[
              "min-h-9 rounded-full border px-3.5 py-1.5 font-mono text-xs transition-colors",
              focus === "blank-slate"
                ? "border-ink bg-ink text-bg"
                : "border-rule-strong bg-panel text-ink hover:border-ink",
            ].join(" ")}
          >
            Old view: &ldquo;Blank slate&rdquo; (behaviorism)
          </button>
          <button
            type="button"
            aria-pressed={focus === "biology-debate"}
            onClick={() => {
              setManualFocus("biology-debate");
              playback.setManualProgress(0.75);
            }}
            className={[
              "min-h-9 rounded-full border px-3.5 py-1.5 font-mono text-xs transition-colors",
              focus === "biology-debate"
                ? "border-ink bg-ink text-bg"
                : "border-rule-strong bg-panel text-ink hover:border-ink",
            ].join(" ")}
          >
            Modern view: Gene-built machinery + open debate
          </button>
        </div>
      }
    >
      <svg
        viewBox="0 0 560 305"
        role="img"
        aria-label="Comparison between overturned blank-slate behaviorism and gene-built brain machinery with an active scientific debate branch"
        className="block h-auto w-full"
      >
        <rect
          x="8"
          y="8"
          width="544"
          height="289"
          rx="12"
          fill="var(--panel)"
          stroke="var(--rule)"
          strokeWidth="1"
        />

        {/* Left card: Overturned Behaviorism */}
        <g opacity={focus === "blank-slate" ? 1 : 0.62}>
          <rect
            x="22"
            y="26"
            width="206"
            height="252"
            rx="10"
            fill="var(--bg)"
            stroke={focus === "blank-slate" ? "var(--ink)" : "var(--rule-strong)"}
            strokeWidth={focus === "blank-slate" ? "2.2" : "1.2"}
          />
          <text
            x="38"
            y="50"
            fill="var(--muted)"
            fontSize="11"
            style={{ fontFamily: "var(--font-mono)" }}
          >
            OVERTURNED BELIEF
          </text>
          <text
            x="38"
            y="72"
            fill="var(--ink)"
            fontSize="16"
            fontWeight="600"
            style={{ fontFamily: "var(--font-serif)" }}
          >
            Behaviorism
          </text>

          {/* Empty slate tablet */}
          <rect
            x="48"
            y="96"
            width="154"
            height="104"
            rx="8"
            fill="var(--panel)"
            stroke="var(--rule-strong)"
            strokeWidth="1.6"
            strokeDasharray="5 3"
          />
          <text
            x="125"
            y="144"
            textAnchor="middle"
            fill="var(--ink)"
            fontSize="14"
            fontWeight="600"
            style={{ fontFamily: "var(--font-sans)" }}
          >
            &ldquo;Blank slate&rdquo;
          </text>
          <text
            x="125"
            y="165"
            textAnchor="middle"
            fill="var(--muted)"
            fontSize="11.5"
            style={{ fontFamily: "var(--font-sans)" }}
          >
            No built-in machinery
          </text>

          {/* Overturned diagonal mark */}
          <line
            x1="46"
            y1="230"
            x2="204"
            y2="230"
            stroke="var(--accent-btn)"
            strokeWidth="1.6"
          />
          <text
            x="125"
            y="252"
            textAnchor="middle"
            fill="var(--accent-ink)"
            fontSize="11.5"
            fontWeight="600"
            style={{ fontFamily: "var(--font-mono)" }}
          >
            ✕ Overturned by brain science
          </text>
        </g>

        {/* Right card: Biological consensus + Open Debate */}
        <g opacity={focus === "biology-debate" ? 1 : 0.68}>
          <rect
            x="244"
            y="26"
            width="294"
            height="252"
            rx="10"
            fill="var(--bg)"
            stroke={focus === "biology-debate" ? "var(--accent-btn)" : "var(--rule-strong)"}
            strokeWidth={focus === "biology-debate" ? "2.2" : "1.2"}
          />
          <text
            x="260"
            y="50"
            fill="var(--accent-ink)"
            fontSize="11"
            style={{ fontFamily: "var(--font-mono)" }}
          >
            SHARED CONSENSUS + OPEN DEBATE
          </text>

          {/* Consensus trunk */}
          <rect
            x="262"
            y="64"
            width="258"
            height="48"
            rx="8"
            fill="color-mix(in oklab, var(--accent-btn) 18%, var(--panel))"
            stroke="var(--accent-btn)"
            strokeWidth="1.8"
          />
          <text
            x="391"
            y="84"
            textAnchor="middle"
            fill="var(--ink)"
            fontSize="13"
            fontWeight="600"
            style={{ fontFamily: "var(--font-sans)" }}
          >
            Genes build brain machinery for language
          </text>
          <text
            x="391"
            y="101"
            textAnchor="middle"
            fill="var(--muted)"
            fontSize="11"
            style={{ fontFamily: "var(--font-mono)" }}
          >
            Agreed across modern brain science
          </text>

          {/* Open debate fork */}
          <line x1="350" y1="112" x2="322" y2="140" stroke="var(--ink)" strokeWidth="1.8" />
          <line x1="432" y1="112" x2="460" y2="140" stroke="var(--ink)" strokeWidth="1.8" />

          <rect
            x="260"
            y="140"
            width="124"
            height="68"
            rx="8"
            fill="var(--panel)"
            stroke="var(--ink)"
            strokeWidth="1.4"
          />
          <text
            x="322"
            y="163"
            textAnchor="middle"
            fill="var(--ink)"
            fontSize="12"
            fontWeight="600"
            style={{ fontFamily: "var(--font-sans)" }}
          >
            Language-specific?
          </text>
          <text
            x="322"
            y="182"
            textAnchor="middle"
            fill="var(--muted)"
            fontSize="11"
            style={{ fontFamily: "var(--font-sans)" }}
          >
            Dedicated grammar
          </text>
          <text
            x="322"
            y="197"
            textAnchor="middle"
            fill="var(--muted)"
            fontSize="11"
            style={{ fontFamily: "var(--font-sans)" }}
          >
            rules
          </text>

          <rect
            x="398"
            y="140"
            width="124"
            height="68"
            rx="8"
            fill="var(--panel)"
            stroke="var(--ink)"
            strokeWidth="1.4"
          />
          <text
            x="460"
            y="163"
            textAnchor="middle"
            fill="var(--ink)"
            fontSize="12"
            fontWeight="600"
            style={{ fontFamily: "var(--font-sans)" }}
          >
            General thinking?
          </text>
          <text
            x="460"
            y="182"
            textAnchor="middle"
            fill="var(--muted)"
            fontSize="11"
            style={{ fontFamily: "var(--font-sans)" }}
          >
            Same biology powers
          </text>
          <text
            x="460"
            y="197"
            textAnchor="middle"
            fill="var(--muted)"
            fontSize="11"
            style={{ fontFamily: "var(--font-sans)" }}
          >
            broader thought
          </text>

          {/* Newly documented languages footer inside card */}
          <rect
            x="260"
            y="222"
            width="262"
            height="42"
            rx="8"
            fill="var(--panel)"
            stroke="var(--rule-strong)"
            strokeWidth="1.2"
          />
          <text
            x="391"
            y="241"
            textAnchor="middle"
            fill="var(--ink)"
            fontSize="11.5"
            fontWeight="600"
            style={{ fontFamily: "var(--font-sans)" }}
          >
            Thousands of newly documented languages
          </text>
          <text
            x="391"
            y="256"
            textAnchor="middle"
            fill="var(--muted)"
            fontSize="10.5"
            style={{ fontFamily: "var(--font-mono)" }}
          >
            Continue reshaping linguistics today
          </text>
        </g>
      </svg>
    </VisualFrame>
  );
}

export const EDU02Visual = createLessonVisual({
  1: Edu02Scene1,
  2: Edu02Scene2,
  3: Edu02Scene3,
  4: Edu02Scene4,
});

export default EDU02Visual;
