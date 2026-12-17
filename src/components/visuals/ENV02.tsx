"use client";

import { useState } from "react";
import { VisualFrame } from "./VisualFrame";
import { createLessonVisual } from "./registry";
import type { SceneVisualRendererProps } from "./types";
import { useScenePlayback } from "./useScenePlayback";

export const ENV02_SCENES = [1, 2, 3, 4] as const;

function Env02Scene1({ passageCode, scene, totalScenes, accentColor }: SceneVisualRendererProps) {
  const playback = useScenePlayback({ durationMs: 5000 });
  const [spotlightFresh, setSpotlightFresh] = useState(false);

  const emphasizeFresh = spotlightFresh || playback.progress >= 0.45;

  return (
    <VisualFrame
      passageCode={passageCode}
      scene={scene}
      totalScenes={totalScenes}
      accentColor={accentColor}
      stageLabel="Zooming water grid"
      srDescription="A 10 by 10 grid of 100 water cells where 97.5 cells represent salty ocean water and only 2.5 cells represent Earth's fresh water."
      liveAnnouncement={
        emphasizeFresh
          ? "Highlighting the 2.5 fresh water cells out of 100 total water cells; 97.5 cells are salty ocean."
          : "Showing all 100 cells of Earth's water: 97.5% salty ocean and 2.5% fresh water."
      }
      whatToNotice="Out of 100 cells of Earth's water, 97.5 are salty ocean—every forest, farm, and city depends on the remaining 2.5 fresh cells."
      isPlaying={playback.isPlaying}
      progress={playback.progress}
      onTogglePlay={playback.togglePlay}
      onReplay={playback.replay}
      controls={
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Water grid focus">
          <button
            type="button"
            aria-pressed={!spotlightFresh}
            onClick={() => {
              setSpotlightFresh(false);
              playback.setManualProgress(0);
            }}
            className={[
              "min-h-9 rounded-full border px-3.5 py-1.5 font-mono text-xs transition-colors",
              !spotlightFresh
                ? "border-ink bg-ink text-bg"
                : "border-rule-strong bg-panel text-ink hover:border-ink",
            ].join(" ")}
          >
            All Earth&apos;s water (100 cells)
          </button>
          <button
            type="button"
            aria-pressed={spotlightFresh}
            onClick={() => setSpotlightFresh(true)}
            className={[
              "min-h-9 rounded-full border px-3.5 py-1.5 font-mono text-xs transition-colors",
              spotlightFresh
                ? "border-accent bg-accent text-on-accent"
                : "border-rule-strong bg-panel text-ink hover:border-ink",
            ].join(" ")}
          >
            Spotlight 2.5 fresh cells
          </button>
        </div>
      }
    >
      <svg
        viewBox="0 0 560 300"
        role="img"
        aria-label="100-cell water grid showing 97.5 salty ocean cells and 2.5 fresh water cells"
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

        {/* 10 x 10 grid: cells 0..96 salty (97), cell 97 half salty / half fresh (0.5 + 0.5), cells 98..99 fresh (2) */}
        <g transform="translate(34, 30)">
          {Array.from({ length: 100 }).map((_, idx) => {
            const col = idx % 10;
            const row = Math.floor(idx / 10);
            const x = col * 24;
            const y = row * 24;

            if (idx < 97) {
              return (
                <rect
                  key={idx}
                  x={x}
                  y={y}
                  width="20"
                  height="20"
                  rx="3"
                  fill="color-mix(in oklab, #2c6e9b 42%, var(--bg))"
                  stroke="var(--rule-strong)"
                  strokeWidth="0.9"
                  opacity={emphasizeFresh ? 0.3 : 0.9}
                />
              );
            }

            if (idx === 97) {
              // Half salty (left 10px), half fresh (right 10px) -> 97.5 vs 2.5!
              return (
                <g key={idx}>
                  <rect
                    x={x}
                    y={y}
                    width="10"
                    height="20"
                    fill="color-mix(in oklab, #2c6e9b 42%, var(--bg))"
                    opacity={emphasizeFresh ? 0.3 : 0.9}
                  />
                  <rect
                    x={x + 10}
                    y={y}
                    width="10"
                    height="20"
                    fill="var(--accent-btn)"
                  />
                  <rect
                    x={x}
                    y={y}
                    width="20"
                    height="20"
                    rx="3"
                    fill="none"
                    stroke={emphasizeFresh ? "var(--ink)" : "var(--rule-strong)"}
                    strokeWidth={emphasizeFresh ? "1.8" : "1"}
                  />
                </g>
              );
            }

            return (
              <rect
                key={idx}
                x={x}
                y={y}
                width="20"
                height="20"
                rx="3"
                fill="var(--accent-btn)"
                stroke="var(--ink)"
                strokeWidth={emphasizeFresh ? "2" : "1.1"}
              />
            );
          })}
        </g>

        {/* Legend & passage facts on right */}
        <g transform="translate(298, 34)">
          <rect
            x="0"
            y="0"
            width="234"
            height="102"
            rx="10"
            fill="var(--bg)"
            stroke="var(--rule-strong)"
            strokeWidth="1.3"
          />
          <rect
            x="16"
            y="18"
            width="16"
            height="16"
            rx="3"
            fill="color-mix(in oklab, #2c6e9b 42%, var(--bg))"
            stroke="var(--rule-strong)"
          />
          <text x="42" y="31" fill="var(--ink)" fontSize="14" fontWeight="600">
            97.5% Salty ocean
          </text>
          <text x="42" y="48" fill="var(--muted)" fontSize="11.5">
            97.5 of 100 cells (undrinkable)
          </text>

          <rect
            x="16"
            y="62"
            width="16"
            height="16"
            rx="3"
            fill="var(--accent-btn)"
            stroke="var(--ink)"
          />
          <text x="42" y="75" fill="var(--ink)" fontSize="14" fontWeight="600">
            2.5% Fresh water
          </text>
          <text x="42" y="91" fill="var(--muted)" fontSize="11.5">
            2.5 cells for all land life
          </text>

          <rect
            x="0"
            y="118"
            width="234"
            height="114"
            rx="10"
            fill="var(--bg)"
            stroke="var(--rule-strong)"
            strokeWidth="1.2"
          />
          <text
            x="16"
            y="142"
            fill="var(--muted)"
            fontSize="11"
            style={{ fontFamily: "var(--font-mono)" }}
          >
            HUMAN NEED
          </text>
          <text x="16" y="166" fill="var(--ink)" fontSize="13.5" fontWeight="600">
            Bodies at birth: ~75% water
          </text>
          <text x="16" y="190" fill="var(--ink)" fontSize="12.5">
            Cannot survive even a week
          </text>
          <text x="16" y="208" fill="var(--ink)" fontSize="12.5">
            without fresh water.
          </text>
        </g>
      </svg>
    </VisualFrame>
  );
}

function Env02Scene2({ passageCode, scene, totalScenes, accentColor }: SceneVisualRendererProps) {
  const playback = useScenePlayback({ durationMs: 5200 });
  const [magnifySurface, setMagnifySurface] = useState(true);

  const showMagnifier = magnifySurface || playback.progress >= 0.4;

  return (
    <VisualFrame
      passageCode={passageCode}
      scene={scene}
      totalScenes={totalScenes}
      accentColor={accentColor}
      stageLabel="Zooming water grid"
      notToScale
      srDescription="Zooming into Earth's 2.5% fresh water across three separate approximate bars—not a 100% stacked bar: up to 70% locked in polar ice caps and glaciers, nearly 30% underground groundwater, and just 0.3% in visible rivers, streams, and great lakes (shown with a magnifier)."
      liveAnnouncement={
        showMagnifier
          ? "Magnifying the 0.3% surface water sliver: visible rivers, streams, and great lakes hold just 0.3%, compared with nearly 30% underground groundwater and up to 70% in polar ice caps and glaciers."
          : "Showing separate approximate shares of fresh water: up to 70% polar ice and glaciers, nearly 30% groundwater, and just 0.3% visible rivers and lakes."
      }
      whatToNotice="Up to 70% of fresh water is frozen in ice caps and glaciers; hidden groundwater holds nearly 30%, while visible rivers, streams, and great lakes hold just 0.3%."
      isPlaying={playback.isPlaying}
      progress={playback.progress}
      onTogglePlay={playback.togglePlay}
      onReplay={playback.replay}
      controls={
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            aria-pressed={magnifySurface}
            onClick={() => setMagnifySurface((v) => !v)}
            className={[
              "min-h-9 rounded-full border px-3.5 py-1.5 font-mono text-xs transition-colors",
              magnifySurface
                ? "border-ink bg-ink text-bg"
                : "border-rule-strong bg-panel text-ink hover:border-ink",
            ].join(" ")}
          >
            {magnifySurface ? "Magnifying glass on 0.3%: ON" : "Magnifying glass on 0.3%: OFF"}
          </button>
        </div>
      }
    >
      <svg
        viewBox="0 0 560 300"
        role="img"
        aria-label="Three separate approximate horizontal bars comparing polar ice caps, underground groundwater, and a magnified 0.3% sliver of rivers and lakes"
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
          style={{ fontFamily: "var(--font-mono)" }}
        >
          INSIDE EARTH&apos;S 2.5% FRESH WATER · APPROXIMATE SHARES (SEPARATE BARS)
        </text>

        {/* Bar 1: Up to 70% Polar ice caps and glaciers */}
        <g transform="translate(26, 54)">
          <text x="0" y="14" fill="var(--ink)" fontSize="13.5" fontWeight="600">
            Polar ice caps &amp; glaciers — Up to 70%
          </text>
          <rect x="0" y="22" width="340" height="28" rx="6" fill="var(--bg)" stroke="var(--rule-strong)" />
          <rect
            x="0"
            y="22"
            width="238"
            height="28"
            rx="6"
            fill="color-mix(in oklab, #2c6e9b 36%, var(--panel))"
            stroke="var(--ink)"
            strokeWidth="1.4"
          />
          <text x="12" y="40" fill="var(--ink)" fontSize="11.5" style={{ fontFamily: "var(--font-mono)" }}>
            Locked away in ice
          </text>
        </g>

        {/* Bar 2: Nearly 30% Underground groundwater */}
        <g transform="translate(26, 122)">
          <text x="0" y="14" fill="var(--ink)" fontSize="13.5" fontWeight="600">
            Underground groundwater — Nearly 30%
          </text>
          <rect x="0" y="22" width="340" height="28" rx="6" fill="var(--bg)" stroke="var(--rule-strong)" />
          <rect
            x="0"
            y="22"
            width="102"
            height="28"
            rx="6"
            fill="color-mix(in oklab, #3b7a57 38%, var(--panel))"
            stroke="var(--ink)"
            strokeWidth="1.4"
          />
          <text x="112" y="40" fill="var(--muted)" fontSize="11.5">
            Rock crevices &amp; deep caverns (quiet lifeline)
          </text>
        </g>

        {/* Bar 3: Just 0.3% Rivers, streams, and great lakes */}
        <g transform="translate(26, 192)">
          <text x="0" y="14" fill="var(--ink)" fontSize="13.5" fontWeight="600">
            Visible rivers, streams &amp; great lakes — Just 0.3%
          </text>
          <rect x="0" y="22" width="340" height="28" rx="6" fill="var(--bg)" stroke="var(--rule-strong)" />
          {/* Tiny 2.5px sliver representing 0.3% */}
          <rect
            x="0"
            y="22"
            width="3"
            height="28"
            fill="var(--accent-btn)"
          />
          <text x="14" y="40" fill="var(--accent-ink)" fontSize="11.5" fontWeight="600">
            ← Tiny 0.3% sliver
          </text>
        </g>

        {/* Magnified lens inset for 0.3% */}
        {showMagnifier ? (
          <g>
            <line
              x1="30"
              y1="228"
              x2="394"
              y2="168"
              stroke="var(--accent-btn)"
              strokeWidth="1.5"
              strokeDasharray="4 3"
            />
            <circle
              cx="458"
              cy="158"
              r="72"
              fill="var(--bg)"
              stroke="var(--accent-btn)"
              strokeWidth="2.4"
            />
            <text
              x="458"
              y="124"
              textAnchor="middle"
              fill="var(--accent-ink)"
              fontSize="10.5"
              fontWeight="600"
              style={{ fontFamily: "var(--font-mono)" }}
            >
              MAGNIFIED VIEW
            </text>
            <rect
              x="426"
              y="136"
              width="64"
              height="20"
              rx="4"
              fill="var(--accent-btn)"
            />
            <text
              x="458"
              y="150"
              textAnchor="middle"
              fill="#ffffff"
              fontSize="11.5"
              fontWeight="700"
              style={{ fontFamily: "var(--font-mono)" }}
            >
              0.3%
            </text>
            <text x="458" y="178" textAnchor="middle" fill="var(--ink)" fontSize="11.5">
              All visible rivers,
            </text>
            <text x="458" y="194" textAnchor="middle" fill="var(--ink)" fontSize="11.5">
              streams &amp; lakes
            </text>
          </g>
        ) : null}
      </svg>
    </VisualFrame>
  );
}

type PlaceChoice = "seattle" | "sahara";

function Env02Scene3({ passageCode, scene, totalScenes, accentColor }: SceneVisualRendererProps) {
  const playback = useScenePlayback({ durationMs: 5000 });
  const [place, setPlace] = useState<PlaceChoice>("seattle");

  const activePlace: PlaceChoice = playback.isPlaying
    ? playback.progress < 0.5
      ? "seattle"
      : "sahara"
    : place;

  return (
    <VisualFrame
      passageCode={passageCode}
      scene={scene}
      totalScenes={totalScenes}
      accentColor={accentColor}
      stageLabel="Zooming water grid"
      notToScale
      srDescription="Local water contrast comparing wet Seattle with the dry Sahara alongside a 100-cell freshwater demand grid showing that everyday household habits use only 8%."
      liveAnnouncement={`Comparing local water stress: ${activePlace === "seattle" ? "Seattle (abundant rain)" : "the Sahara (extreme aridity)"}. Globally, everyday household habits—drinking, cooking, bathing, and cleaning—use only 8% of fresh water.`}
      whatToNotice="Water stress is always local—Seattle is not the Sahara—and everyday household habits account for only 8% of global freshwater use."
      isPlaying={playback.isPlaying}
      progress={playback.progress}
      onTogglePlay={playback.togglePlay}
      onReplay={playback.replay}
      controls={
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Local water contrast">
          <button
            type="button"
            aria-pressed={activePlace === "seattle"}
            onClick={() => {
              setPlace("seattle");
              playback.setManualProgress(0.2);
            }}
            className={[
              "min-h-9 rounded-full border px-3.5 py-1.5 font-mono text-xs transition-colors",
              activePlace === "seattle"
                ? "border-ink bg-ink text-bg"
                : "border-rule-strong bg-panel text-ink hover:border-ink",
            ].join(" ")}
          >
            Local lens: Wet (Seattle)
          </button>
          <button
            type="button"
            aria-pressed={activePlace === "sahara"}
            onClick={() => {
              setPlace("sahara");
              playback.setManualProgress(0.8);
            }}
            className={[
              "min-h-9 rounded-full border px-3.5 py-1.5 font-mono text-xs transition-colors",
              activePlace === "sahara"
                ? "border-ink bg-ink text-bg"
                : "border-rule-strong bg-panel text-ink hover:border-ink",
            ].join(" ")}
          >
            Local lens: Dry (Sahara)
          </button>
        </div>
      }
    >
      <svg
        viewBox="0 0 560 295"
        role="img"
        aria-label="Local contrast between Seattle and the Sahara paired with a 100-cell grid highlighting 8% household freshwater use"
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

        {/* Left card: Local water stress contrast */}
        <rect
          x="24"
          y="28"
          width="244"
          height="238"
          rx="10"
          fill="var(--bg)"
          stroke="var(--ink)"
          strokeWidth="1.6"
        />
        <text
          x="40"
          y="52"
          fill="var(--muted)"
          fontSize="11"
          style={{ fontFamily: "var(--font-mono)" }}
        >
          WATER STRESS IS LOCAL
        </text>
        <text
          x="40"
          y="78"
          fill="var(--ink)"
          fontSize="20"
          style={{ fontFamily: "var(--font-serif)" }}
        >
          {activePlace === "seattle" ? "Seattle (Wet climate)" : "The Sahara (Arid desert)"}
        </text>

        {activePlace === "seattle" ? (
          <g transform="translate(44, 102)">
            {/* Rain clouds + lush water */}
            <path
              d="M 28 32 C 16 32, 12 18, 24 14 C 30 2, 50 2, 58 12 C 72 12, 76 32, 62 32 Z"
              fill="color-mix(in oklab, #2c6e9b 36%, var(--panel))"
              stroke="var(--ink)"
              strokeWidth="1.5"
            />
            {[24, 38, 52].map((rx, i) => (
              <line
                key={i}
                x1={rx}
                y1="40"
                x2={rx - 6}
                y2="58"
                stroke="#2c6e9b"
                strokeWidth="2.2"
                strokeLinecap="round"
              />
            ))}
            <rect
              x="0"
              y="74"
              width="200"
              height="24"
              rx="6"
              fill="color-mix(in oklab, #2c6e9b 36%, var(--panel))"
              stroke="var(--ink)"
            />
            <text x="100" y="90" textAnchor="middle" fill="var(--ink)" fontSize="11.5" fontWeight="600">
              Frequent rain &amp; surface supply
            </text>
          </g>
        ) : (
          <g transform="translate(44, 102)">
            {/* Sun + dry dunes */}
            <circle
              cx="44"
              cy="24"
              r="16"
              fill="color-mix(in oklab, #c27d2b 45%, var(--panel))"
              stroke="var(--ink)"
              strokeWidth="1.5"
            />
            <path
              d="M 0 92 Q 52 62 104 92 T 200 92 L 200 102 L 0 102 Z"
              fill="color-mix(in oklab, #c27d2b 28%, var(--panel))"
              stroke="var(--ink)"
              strokeWidth="1.4"
            />
            <text x="100" y="124" textAnchor="middle" fill="var(--accent-ink)" fontSize="11.5" fontWeight="600">
              Scarce local rainfall
            </text>
          </g>
        )}

        <text x="40" y="246" fill="var(--muted)" fontSize="11.5">
          Demand soared with population &amp; industry
        </text>

        {/* Right card: 100-cell freshwater use grid showing 8% household */}
        <rect
          x="286"
          y="28"
          width="250"
          height="238"
          rx="10"
          fill="var(--bg)"
          stroke="var(--rule-strong)"
          strokeWidth="1.4"
        />
        <text
          x="302"
          y="52"
          fill="var(--muted)"
          fontSize="11"
          style={{ fontFamily: "var(--font-mono)" }}
        >
          GLOBAL FRESHWATER USE
        </text>

        <g transform="translate(302, 66)">
          {Array.from({ length: 100 }).map((_, idx) => {
            const col = idx % 10;
            const row = Math.floor(idx / 10);
            const isHousehold = idx < 8;
            return (
              <rect
                key={idx}
                x={col * 15}
                y={row * 15}
                width="12"
                height="12"
                rx="2"
                fill={isHousehold ? "var(--accent-btn)" : "var(--panel)"}
                stroke={isHousehold ? "var(--ink)" : "var(--rule-strong)"}
                strokeWidth={isHousehold ? "1.2" : "0.8"}
              />
            );
          })}
        </g>

        <text x="462" y="96" fill="var(--accent-ink)" fontSize="22" fontWeight="700" style={{ fontFamily: "var(--font-mono)" }}>
          8%
        </text>
        <text x="462" y="116" fill="var(--ink)" fontSize="11.5" fontWeight="600">
          Household
        </text>
        <text x="462" y="133" fill="var(--muted)" fontSize="11">
          Drinking,
        </text>
        <text x="462" y="148" fill="var(--muted)" fontSize="11">
          cooking,
        </text>
        <text x="462" y="163" fill="var(--muted)" fontSize="11">
          bathing,
        </text>
        <text x="462" y="178" fill="var(--muted)" fontSize="11">
          cleaning
        </text>
        <text x="302" y="242" fill="var(--muted)" fontSize="11.5" style={{ fontFamily: "var(--font-mono)" }}>
          Other 92 cells → hidden uses
        </text>
      </svg>
    </VisualFrame>
  );
}

type SectorReveal = "home" | "industry" | "all";

function Env02Scene4({ passageCode, scene, totalScenes, accentColor }: SceneVisualRendererProps) {
  const playback = useScenePlayback({ durationMs: 5400 });
  const [manualReveal, setManualReveal] = useState<SectorReveal | null>("all");

  const autoReveal: SectorReveal =
    playback.progress < 0.3 ? "home" : playback.progress < 0.65 ? "industry" : "all";
  const reveal: SectorReveal = playback.isPlaying ? autoReveal : (manualReveal ?? autoReveal);

  return (
    <VisualFrame
      passageCode={passageCode}
      scene={scene}
      totalScenes={totalScenes}
      accentColor={accentColor}
      stageLabel="Zooming water grid"
      srDescription="100-cell global freshwater use grid revealing 8% household habits, 22% industry for power and manufacturing from paper to microchips, and roughly 70% agriculture including meat-heavy diets."
      liveAnnouncement={
        reveal === "home"
          ? "Showing 8% household use (8 cells); 92% still unrevealed."
          : reveal === "industry"
            ? "Revealed 22% industry use (power, paper to microchips) alongside 8% household use."
            : "Revealed all sectors: 8% household, 22% industry, and roughly 70% agriculture (92% combined for industry and agriculture)."
      }
      whatToNotice="The other 92% of freshwater use sits behind everyday goods and food: 22% in industry (power, paper to microchips) and roughly 70% in agriculture."
      isPlaying={playback.isPlaying}
      progress={playback.progress}
      onTogglePlay={() => {
        setManualReveal(null);
        playback.togglePlay();
      }}
      onReplay={() => {
        setManualReveal(null);
        playback.replay();
      }}
      controls={
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Reveal freshwater sectors">
          <button
            type="button"
            aria-pressed={reveal === "home"}
            onClick={() => {
              setManualReveal("home");
              playback.setManualProgress(0.15);
            }}
            className={[
              "min-h-9 rounded-full border px-3.5 py-1.5 font-mono text-xs transition-colors",
              reveal === "home"
                ? "border-ink bg-ink text-bg"
                : "border-rule-strong bg-panel text-ink hover:border-ink",
            ].join(" ")}
          >
            1. Household (8%)
          </button>
          <button
            type="button"
            aria-pressed={reveal === "industry"}
            onClick={() => {
              setManualReveal("industry");
              playback.setManualProgress(0.5);
            }}
            className={[
              "min-h-9 rounded-full border px-3.5 py-1.5 font-mono text-xs transition-colors",
              reveal === "industry"
                ? "border-ink bg-ink text-bg"
                : "border-rule-strong bg-panel text-ink hover:border-ink",
            ].join(" ")}
          >
            2. + Industry (22%)
          </button>
          <button
            type="button"
            aria-pressed={reveal === "all"}
            onClick={() => {
              setManualReveal("all");
              playback.setManualProgress(0.95);
            }}
            className={[
              "min-h-9 rounded-full border px-3.5 py-1.5 font-mono text-xs transition-colors",
              reveal === "all"
                ? "border-ink bg-ink text-bg"
                : "border-rule-strong bg-panel text-ink hover:border-ink",
            ].join(" ")}
          >
            3. + Agriculture (~70%)
          </button>
        </div>
      }
    >
      <svg
        viewBox="0 0 560 300"
        role="img"
        aria-label="100-cell freshwater grid partitioned into 8% household, 22% industry, and roughly 70% agriculture"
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

        {/* 10 x 10 grid: 0..7 Household (8%), 8..29 Industry (22%), 30..99 Agriculture (~70%) */}
        <g transform="translate(34, 30)">
          {Array.from({ length: 100 }).map((_, idx) => {
            const col = idx % 10;
            const row = Math.floor(idx / 10);
            const isHome = idx < 8;
            const isIndustry = idx >= 8 && idx < 30;
            const showIndustry = reveal === "industry" || reveal === "all";
            const showAgri = reveal === "all";

            let fill = "var(--bg)";
            let stroke = "var(--rule-strong)";
            if (isHome) {
              fill = "var(--accent-btn)";
              stroke = "var(--ink)";
            } else if (isIndustry && showIndustry) {
              fill = "color-mix(in oklab, #2c6e9b 48%, var(--panel))";
              stroke = "var(--ink)";
            } else if (!isHome && !isIndustry && showAgri) {
              fill = "color-mix(in oklab, #3b7a57 46%, var(--panel))";
              stroke = "var(--ink)";
            }

            return (
              <rect
                key={idx}
                x={col * 24}
                y={row * 24}
                width="20"
                height="20"
                rx="3"
                fill={fill}
                stroke={stroke}
                strokeWidth="1"
              />
            );
          })}
        </g>

        {/* Sector legend cards on right */}
        <g transform="translate(296, 30)">
          <rect x="0" y="0" width="238" height="64" rx="9" fill="var(--bg)" stroke="var(--rule-strong)" />
          <rect x="14" y="16" width="14" height="14" rx="3" fill="var(--accent-btn)" stroke="var(--ink)" />
          <text x="36" y="28" fill="var(--ink)" fontSize="13.5" fontWeight="600">
            Household — 8%
          </text>
          <text x="36" y="47" fill="var(--muted)" fontSize="11.5">
            Everyday home habits
          </text>

          <rect
            x="0"
            y="78"
            width="238"
            height="74"
            rx="9"
            fill="var(--bg)"
            stroke={reveal !== "home" ? "var(--ink)" : "var(--rule-strong)"}
            opacity={reveal !== "home" ? 1 : 0.5}
          />
          <rect
            x="14"
            y="94"
            width="14"
            height="14"
            rx="3"
            fill="color-mix(in oklab, #2c6e9b 48%, var(--panel))"
            stroke="var(--ink)"
          />
          <text x="36" y="106" fill="var(--ink)" fontSize="13.5" fontWeight="600">
            Industry — 22%
          </text>
          <text x="36" y="125" fill="var(--muted)" fontSize="11.5">
            Power &amp; manufacturing
          </text>
          <text x="36" y="141" fill="var(--muted)" fontSize="11.5">
            (paper to microchips)
          </text>

          <rect
            x="0"
            y="166"
            width="238"
            height="74"
            rx="9"
            fill="var(--bg)"
            stroke={reveal === "all" ? "var(--ink)" : "var(--rule-strong)"}
            opacity={reveal === "all" ? 1 : 0.5}
          />
          <rect
            x="14"
            y="182"
            width="14"
            height="14"
            rx="3"
            fill="color-mix(in oklab, #3b7a57 46%, var(--panel))"
            stroke="var(--ink)"
          />
          <text x="36" y="194" fill="var(--ink)" fontSize="13.5" fontWeight="600">
            Agriculture — Roughly 70%
          </text>
          <text x="36" y="213" fill="var(--muted)" fontSize="11.5">
            Farming &amp; water-heavy
          </text>
          <text x="36" y="229" fill="var(--muted)" fontSize="11.5">
            meat diets (22% + 70% = 92%)
          </text>
        </g>
      </svg>
    </VisualFrame>
  );
}

export const ENV02Visual = createLessonVisual({
  1: Env02Scene1,
  2: Env02Scene2,
  3: Env02Scene3,
  4: Env02Scene4,
});

export default ENV02Visual;
