"use client";

import { useState } from "react";
import { VisualFrame } from "./VisualFrame";
import { createLessonVisual } from "./registry";
import type { SceneVisualRendererProps } from "./types";
import { useScenePlayback } from "./useScenePlayback";

export const ENV01_SCENES = [1, 2, 3, 4, 5] as const;

/** Shared isometric ground tile for Carbon town diagrams (schematic, not to scale). */
function IsoGroundTile({ cx = 200, cy = 205, rx = 148, ry = 56 }: { cx?: number; cy?: number; rx?: number; ry?: number }) {
  const top = `${cx},${cy - ry} ${cx + rx},${cy} ${cx},${cy + ry} ${cx - rx},${cy}`;
  const leftSide = `${cx - rx},${cy} ${cx},${cy + ry} ${cx},${cy + ry + 16} ${cx - rx},${cy + 16}`;
  const rightSide = `${cx},${cy + ry} ${cx + rx},${cy} ${cx + rx},${cy + 16} ${cx},${cy + ry + 16}`;
  return (
    <g>
      <polygon
        points={leftSide}
        fill="color-mix(in oklab, var(--ink) 18%, var(--bg))"
        stroke="var(--rule-strong)"
        strokeWidth="1.2"
      />
      <polygon
        points={rightSide}
        fill="color-mix(in oklab, var(--ink) 26%, var(--bg))"
        stroke="var(--rule-strong)"
        strokeWidth="1.2"
      />
      <polygon
        points={top}
        fill="color-mix(in oklab, #3b7a57 20%, var(--panel))"
        stroke="var(--ink)"
        strokeWidth="1.5"
      />
    </g>
  );
}

function IsoHouse({ x, y, solar = false }: { x: number; y: number; solar?: boolean }) {
  return (
    <g transform={`translate(${x}, ${y})`}>
      {/* Left wall */}
      <polygon
        points="-20,0 0,10 0,30 -20,20"
        fill="var(--panel)"
        stroke="var(--ink)"
        strokeWidth="1.3"
      />
      {/* Right wall */}
      <polygon
        points="0,10 20,0 20,20 0,30"
        fill="var(--bg)"
        stroke="var(--ink)"
        strokeWidth="1.3"
      />
      {/* Roof */}
      <polygon
        points="-22,0 0,-14 22,0 0,11"
        fill={
          solar
            ? "color-mix(in oklab, #2c6e9b 45%, var(--panel))"
            : "color-mix(in oklab, var(--accent-btn) 28%, var(--panel))"
        }
        stroke="var(--ink)"
        strokeWidth="1.3"
      />
      {solar ? (
        <line x1="-10" y1="-2" x2="10" y2="-2" stroke="var(--panel)" strokeWidth="1.2" />
      ) : null}
    </g>
  );
}

function IsoTree({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x}, ${y})`}>
      <line x1="0" y1="6" x2="0" y2="18" stroke="var(--ink)" strokeWidth="2.2" />
      <polygon
        points="0,-14 12,8 -12,8"
        fill="color-mix(in oklab, #3b7a57 48%, var(--panel))"
        stroke="var(--ink)"
        strokeWidth="1.2"
      />
    </g>
  );
}

function Env01Scene1({ passageCode, scene, totalScenes, accentColor }: SceneVisualRendererProps) {
  const playback = useScenePlayback({ durationMs: 5400 });
  const [extraGases, setExtraGases] = useState(false);

  const rayOffset = playback.reducedMotion ? 0 : Math.round(playback.progress * 8);

  return (
    <VisualFrame
      passageCode={passageCode}
      scene={scene}
      totalScenes={totalScenes}
      accentColor={accentColor}
      stageLabel="Carbon town"
      notToScale
      srDescription="Isometric town beneath an atmospheric greenhouse gas layer of carbon dioxide and methane. Toggling extra human emissions thickens the blanket so more outgoing heat is trapped."
      liveAnnouncement={
        extraGases
          ? "Extra human emissions active: thicker greenhouse gas layer traps additional heat, warming the planet unnaturally."
          : "Natural greenhouse blanket: carbon dioxide and methane trap enough heat to keep Earth warm enough for life."
      }
      whatToNotice="Greenhouse gases like carbon dioxide and methane naturally keep Earth warm enough for life; extra gases from human activities trap additional heat."
      isPlaying={playback.isPlaying}
      progress={playback.progress}
      onTogglePlay={playback.togglePlay}
      onReplay={playback.replay}
      controls={
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Greenhouse gas layer">
          <button
            type="button"
            aria-pressed={!extraGases}
            onClick={() => setExtraGases(false)}
            className={[
              "min-h-9 rounded-full border px-3.5 py-1.5 font-mono text-xs transition-colors",
              !extraGases
                ? "border-ink bg-ink text-bg"
                : "border-rule-strong bg-panel text-ink hover:border-ink",
            ].join(" ")}
          >
            Natural gas blanket (life-supporting)
          </button>
          <button
            type="button"
            aria-pressed={extraGases}
            onClick={() => setExtraGases(true)}
            className={[
              "min-h-9 rounded-full border px-3.5 py-1.5 font-mono text-xs transition-colors",
              extraGases
                ? "border-accent bg-accent text-on-accent"
                : "border-rule-strong bg-panel text-ink hover:border-ink",
            ].join(" ")}
          >
            + Extra human emissions
          </button>
        </div>
      }
    >
      <svg
        viewBox="0 0 560 300"
        role="img"
        aria-label="Isometric town under a greenhouse gas blanket showing incoming sunlight and trapped heat"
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

        {/* Greenhouse gas arch blanket */}
        <path
          d="M 46 132 Q 280 42 514 132"
          fill="none"
          stroke={extraGases ? "var(--accent-btn)" : "#2c6e9b"}
          strokeWidth={extraGases ? "22" : "10"}
          strokeLinecap="round"
          opacity={extraGases ? 0.34 : 0.25}
        />
        <path
          d="M 46 132 Q 280 42 514 132"
          fill="none"
          stroke={extraGases ? "var(--accent-btn)" : "var(--ink)"}
          strokeWidth="1.8"
          strokeDasharray="6 4"
        />

        <text
          x="280"
          y="64"
          textAnchor="middle"
          fill="var(--ink)"
          fontSize="12.5"
          fontWeight="600"
          style={{ fontFamily: "var(--font-mono)" }}
        >
          {extraGases
            ? "THICKENED LAYER · EXTRA CO₂ & METHANE"
            : "NATURAL BLANKET · CARBON DIOXIDE & METHANE"}
        </text>

        {/* Isometric town island */}
        <IsoGroundTile cx={280} cy={214} rx={168} ry={52} />
        <IsoTree x={188} y={198} />
        <IsoTree x={218} y={214} />
        <IsoHouse x={274} y={196} />
        <IsoHouse x={332} y={208} />
        {extraGases ? (
          <g transform="translate(374, 184)">
            <rect x="-8" y="0" width="16" height="26" fill="var(--bg)" stroke="var(--ink)" strokeWidth="1.3" />
            <circle cx="0" cy="-10" r="6" fill="var(--muted)" opacity="0.55" />
            <circle cx="6" cy="-22" r="8" fill="var(--muted)" opacity="0.4" />
          </g>
        ) : null}

        {/* Incoming solar heat arrow */}
        <g>
          <line
            x1="150"
            y1={42 + rayOffset}
            x2="210"
            y2={172 + rayOffset}
            stroke="#c27d2b"
            strokeWidth="2.4"
          />
          <polygon points={`210,${172 + rayOffset} 201,${165 + rayOffset} 212,${161 + rayOffset}`} fill="#c27d2b" />
          <text
            x="104"
            y="42"
            fill="var(--ink)"
            fontSize="12"
            style={{ fontFamily: "var(--font-sans)" }}
          >
            Incoming warmth
          </text>
        </g>

        {/* Outgoing escaping heat vs trapped return arrows */}
        <g>
          {/* Some heat still escapes */}
          <line
            x1="316"
            y1="176"
            x2="360"
            y2="46"
            stroke="var(--muted)"
            strokeWidth={extraGases ? "1.3" : "2.2"}
            strokeDasharray="4 3"
          />
          <text
            x="368"
            y="44"
            fill="var(--muted)"
            fontSize="11.5"
            style={{ fontFamily: "var(--font-sans)" }}
          >
            {extraGases ? "Less heat escapes" : "Balanced escape"}
          </text>

          {/* Trapped heat bouncing back from gas blanket */}
          <path
            d="M 278 176 L 280 96 L 252 164"
            fill="none"
            stroke="var(--accent-btn)"
            strokeWidth={extraGases ? "3" : "2"}
          />
          <polygon points="252,164 252,153 261,158" fill="var(--accent-btn)" />

          {extraGases ? (
            <g>
              <path
                d="M 332 182 L 354 106 L 386 174"
                fill="none"
                stroke="var(--accent-btn)"
                strokeWidth="3"
              />
              <polygon points="386,174 377,168 386,163" fill="var(--accent-btn)" />
            </g>
          ) : null}
        </g>

        {/* Status badge */}
        <rect
          x="24"
          y="252"
          width="512"
          height="30"
          rx="15"
          fill="var(--bg)"
          stroke={extraGases ? "var(--accent-btn)" : "var(--rule-strong)"}
          strokeWidth="1.3"
        />
        <text
          x="280"
          y="271"
          textAnchor="middle"
          fill="var(--ink)"
          fontSize="12"
          fontWeight="600"
          style={{ fontFamily: "var(--font-mono)" }}
        >
          {extraGases
            ? "Direction: Extra trapped heat → planet warms unnaturally"
            : "Direction: Natural heat balance → warm enough for life"}
        </text>
      </svg>
    </VisualFrame>
  );
}

function Env01Scene2({ passageCode, scene, totalScenes, accentColor }: SceneVisualRendererProps) {
  const playback = useScenePlayback({ durationMs: 6000 });
  const [fossilFuels, setFossilFuels] = useState(false);
  const [deforestation, setDeforestation] = useState(false);

  // Qualitative bathtub fill direction (no numeric emission values)
  const baseFill = !fossilFuels && !deforestation ? 0.38 : fossilFuels && deforestation ? 0.88 : 0.66;
  const tubLevel = playback.isPlaying && (fossilFuels || deforestation)
    ? 0.38 + (baseFill - 0.38) * Math.min(1, playback.progress * 1.25)
    : baseFill;

  const tubInnerTop = 104;
  const tubInnerHeight = 112;
  const waterHeight = Math.round(tubInnerHeight * tubLevel);
  const waterY = tubInnerTop + (tubInnerHeight - waterHeight);

  return (
    <VisualFrame
      passageCode={passageCode}
      scene={scene}
      totalScenes={totalScenes}
      accentColor={accentColor}
      stageLabel="Carbon town"
      notToScale
      srDescription="Isometric carbon cycle with photosynthesis, animals, and decomposers alongside an atmosphere bathtub. Adding fossil fuel burning widens inflow while deforestation narrows plant absorption, causing the bathtub level to rise."
      liveAnnouncement={`Fossil fuels: ${fossilFuels ? "added" : "off"}. Deforestation: ${deforestation ? "added" : "off"}. Atmosphere bathtub is ${!fossilFuels && !deforestation ? "balanced" : fossilFuels && deforestation ? "overflowing" : "rising"}.`}
      whatToNotice="Nature balances carbon between plants, animals, and decomposers, but burning fossil fuels adds rapid inflow while deforestation shrinks plant absorption—filling the atmosphere like a bathtub."
      isPlaying={playback.isPlaying}
      progress={playback.progress}
      onTogglePlay={playback.togglePlay}
      onReplay={playback.replay}
      controls={
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Carbon cycle pressures">
          <button
            type="button"
            aria-pressed={!fossilFuels && !deforestation}
            onClick={() => {
              setFossilFuels(false);
              setDeforestation(false);
              playback.setManualProgress(0);
            }}
            className={[
              "min-h-9 rounded-full border px-3.5 py-1.5 font-mono text-xs transition-colors",
              !fossilFuels && !deforestation
                ? "border-ink bg-ink text-bg"
                : "border-rule-strong bg-panel text-ink hover:border-ink",
            ].join(" ")}
          >
            Balanced natural cycle
          </button>
          <button
            type="button"
            aria-pressed={fossilFuels}
            onClick={() => setFossilFuels((v) => !v)}
            className={[
              "min-h-9 rounded-full border px-3.5 py-1.5 font-mono text-xs transition-colors",
              fossilFuels
                ? "border-accent bg-accent text-on-accent"
                : "border-rule-strong bg-panel text-ink hover:border-ink",
            ].join(" ")}
          >
            {fossilFuels ? "✓ Burning fossil fuels" : "+ Burn fossil fuels"}
          </button>
          <button
            type="button"
            aria-pressed={deforestation}
            onClick={() => setDeforestation((v) => !v)}
            className={[
              "min-h-9 rounded-full border px-3.5 py-1.5 font-mono text-xs transition-colors",
              deforestation
                ? "border-accent bg-accent text-on-accent"
                : "border-rule-strong bg-panel text-ink hover:border-ink",
            ].join(" ")}
          >
            {deforestation ? "✓ Deforestation" : "+ Deforestation"}
          </button>
        </div>
      }
    >
      <svg
        viewBox="0 0 560 300"
        role="img"
        aria-label="Isometric carbon cycle tile paired with an atmosphere bathtub analogy"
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

        {/* Left side: Isometric Carbon Cycle landscape */}
        <text
          x="26"
          y="34"
          fill="var(--muted)"
          fontSize="11.5"
          style={{ fontFamily: "var(--font-mono)" }}
        >
          CARBON CYCLE
        </text>

        <IsoGroundTile cx={166} cy={204} rx={124} ry={44} />

        {/* Trees (fewer if deforestation is active) */}
        <IsoTree x={104} y={190} />
        {!deforestation ? (
          <>
            <IsoTree x={134} y={204} />
            <IsoTree x={158} y={188} />
          </>
        ) : (
          <g>
            {/* Tree stumps */}
            <rect x="130" y="210" width="8" height="8" fill="var(--ink)" />
            <rect x="154" y="196" width="8" height="8" fill="var(--ink)" />
          </g>
        )}

        {/* Cycle labels on left */}
        <rect x="28" y="52" width="128" height="42" rx="7" fill="var(--bg)" stroke="var(--rule-strong)" />
        <text x="92" y="70" textAnchor="middle" fill="var(--ink)" fontSize="11.5" fontWeight="600">
          Photosynthesis ↓
        </text>
        <text x="92" y="85" textAnchor="middle" fill="var(--muted)" fontSize="10.5">
          {deforestation ? "Fewer plants absorb CO₂" : "Plants absorb CO₂"}
        </text>

        <rect x="170" y="52" width="132" height="42" rx="7" fill="var(--bg)" stroke="var(--rule-strong)" />
        <text x="236" y="70" textAnchor="middle" fill="var(--ink)" fontSize="11.5" fontWeight="600">
          Animals &amp; Decomposers ↑
        </text>
        <text x="236" y="85" textAnchor="middle" fill="var(--muted)" fontSize="10.5">
          Return carbon to air
        </text>

        {/* Fossil fuel smokestack on tile when enabled */}
        {fossilFuels ? (
          <g transform="translate(226, 174)">
            <rect x="-12" y="6" width="24" height="24" fill="var(--bg)" stroke="var(--accent-btn)" strokeWidth="1.8" />
            <rect x="2" y="-14" width="8" height="20" fill="var(--ink)" />
            <text x="0" y="44" textAnchor="middle" fill="var(--accent-ink)" fontSize="10.5" fontWeight="600">
              Ancient carbon ↑↑
            </text>
          </g>
        ) : null}

        {/* Right side: Atmosphere Bathtub */}
        <rect
          x="324"
          y="24"
          width="212"
          height="252"
          rx="10"
          fill="var(--bg)"
          stroke="var(--rule-strong)"
          strokeWidth="1.4"
        />
        <text
          x="340"
          y="46"
          fill="var(--muted)"
          fontSize="11"
          style={{ fontFamily: "var(--font-mono)" }}
        >
          ATMOSPHERE BATHTUB
        </text>

        {/* Tap / Inflow */}
        <path d="M 358 64 H 396 V 82" fill="none" stroke="var(--ink)" strokeWidth="4" strokeLinecap="round" />
        <rect
          x={fossilFuels ? 389 : 393}
          y="82"
          width={fossilFuels ? 14 : 6}
          height="26"
          fill={fossilFuels ? "var(--accent-btn)" : "#2c6e9b"}
        />
        <text x="412" y="78" fill="var(--ink)" fontSize="11.5" fontWeight="600">
          {fossilFuels ? "Inflow: Rapid ↑" : "Inflow: Natural"}
        </text>

        {/* Bathtub basin */}
        <rect
          x="354"
          y={tubInnerTop}
          width="152"
          height={tubInnerHeight}
          rx="10"
          fill="var(--panel)"
          stroke="var(--ink)"
          strokeWidth="2"
        />
        <rect
          x="356"
          y={waterY}
          width="148"
          height={waterHeight}
          rx="8"
          fill={
            fossilFuels && deforestation
              ? "color-mix(in oklab, var(--accent-btn) 38%, var(--panel))"
              : "color-mix(in oklab, #2c6e9b 30%, var(--panel))"
          }
        />

        {/* Overflow droplets when both pressures active */}
        {fossilFuels && deforestation ? (
          <text
            x="430"
            y="126"
            textAnchor="middle"
            fill="var(--ink)"
            fontSize="12"
            fontWeight="700"
            style={{ fontFamily: "var(--font-mono)" }}
          >
            OVERFLOWING ↑
          </text>
        ) : (
          <text
            x="430"
            y="164"
            textAnchor="middle"
            fill="var(--ink)"
            fontSize="12"
            fontWeight="600"
            style={{ fontFamily: "var(--font-mono)" }}
          >
            {!fossilFuels && !deforestation ? "BALANCED LEVEL" : "LEVEL RISING ↑"}
          </text>
        )}

        {/* Drain / Plant absorption */}
        <rect
          x={deforestation ? 426 : 420}
          y="216"
          width={deforestation ? 8 : 20}
          height="24"
          fill="#3b7a57"
        />
        <text x="430" y="258" textAnchor="middle" fill="var(--ink)" fontSize="11.5" fontWeight="600">
          {deforestation ? "Plant drain: Reduced ↓" : "Plant drain: Full"}
        </text>
      </svg>
    </VisualFrame>
  );
}

type FootprintScope = "Individual" | "Group" | "Product";

function Env01Scene3({ passageCode, scene, totalScenes, accentColor }: SceneVisualRendererProps) {
  const playback = useScenePlayback({ durationMs: 4800 });
  const [scope, setScope] = useState<FootprintScope>("Individual");

  const converted = !playback.isPlaying || playback.progress >= 0.45;

  return (
    <VisualFrame
      passageCode={passageCode}
      scene={scene}
      totalScenes={totalScenes}
      accentColor={accentColor}
      stageLabel="Carbon town"
      notToScale
      srDescription="Different greenhouse gases trapping varying amounts of heat converted onto a single fair comparison scale measured in tonnes of carbon dioxide equivalent (CO₂e) for an individual, group, or product."
      liveAnnouncement={`Measuring carbon footprint for: ${scope}. Different greenhouse gases are converted into one common unit: tonnes of carbon dioxide equivalent (CO₂e).`}
      whatToNotice="Because different greenhouse gases trap varying amounts of heat, footprints convert them into one common unit—tonnes of CO₂e—for fair comparison."
      isPlaying={playback.isPlaying}
      progress={playback.progress}
      onTogglePlay={playback.togglePlay}
      onReplay={playback.replay}
      controls={
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Carbon footprint subject">
          {(["Individual", "Group", "Product"] as const).map((item) => (
            <button
              key={item}
              type="button"
              aria-pressed={scope === item}
              onClick={() => setScope(item)}
              className={[
                "min-h-9 rounded-full border px-3.5 py-1.5 font-mono text-xs transition-colors",
                scope === item
                  ? "border-ink bg-ink text-bg"
                  : "border-rule-strong bg-panel text-ink hover:border-ink",
              ].join(" ")}
            >
              Subject: {item}
            </button>
          ))}
        </div>
      }
    >
      <svg
        viewBox="0 0 560 285"
        role="img"
        aria-label="Diagram converting different greenhouse gases into tonnes of carbon dioxide equivalent"
        className="block h-auto w-full"
      >
        <rect
          x="8"
          y="8"
          width="544"
          height="269"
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
          FOOTPRINT SUBJECT: {scope.toUpperCase()}
        </text>

        {/* Left: Different gases with different heat-trapping strength (no invented GWP multipliers) */}
        <rect
          x="26"
          y="56"
          width="176"
          height="84"
          rx="9"
          fill="var(--bg)"
          stroke="var(--ink)"
          strokeWidth="1.5"
        />
        <text x="114" y="84" textAnchor="middle" fill="var(--ink)" fontSize="14" fontWeight="600">
          Carbon dioxide
        </text>
        <text x="114" y="106" textAnchor="middle" fill="var(--muted)" fontSize="11.5">
          Traps heat
        </text>

        <rect
          x="26"
          y="156"
          width="176"
          height="88"
          rx="9"
          fill="color-mix(in oklab, var(--accent-btn) 14%, var(--bg))"
          stroke="var(--accent-btn)"
          strokeWidth="1.7"
        />
        <text x="114" y="184" textAnchor="middle" fill="var(--ink)" fontSize="14" fontWeight="600">
          Methane &amp; other gases
        </text>
        <text x="114" y="206" textAnchor="middle" fill="var(--muted)" fontSize="11.5">
          Trap varying amounts
        </text>
        <text x="114" y="223" textAnchor="middle" fill="var(--muted)" fontSize="11.5">
          of heat
        </text>

        {/* Arrows into converter */}
        <line x1="202" y1="98" x2="254" y2="142" stroke="var(--ink)" strokeWidth="2" />
        <line x1="202" y1="200" x2="254" y2="158" stroke="var(--accent-btn)" strokeWidth="2" />

        {/* Middle converter badge */}
        <rect
          x="254"
          y="118"
          width="96"
          height="64"
          rx="10"
          fill="var(--bg)"
          stroke="var(--ink)"
          strokeWidth="1.8"
        />
        <text
          x="302"
          y="146"
          textAnchor="middle"
          fill="var(--ink)"
          fontSize="11.5"
          fontWeight="600"
          style={{ fontFamily: "var(--font-mono)" }}
        >
          FAIR SCALE
        </text>
        <text
          x="302"
          y="165"
          textAnchor="middle"
          fill="var(--muted)"
          fontSize="11"
          style={{ fontFamily: "var(--font-mono)" }}
        >
          Convert →
        </text>

        <line
          x1="350"
          y1="150"
          x2="382"
          y2="150"
          stroke={converted ? "var(--accent-btn)" : "var(--muted)"}
          strokeWidth="2.4"
        />

        {/* Right: Single CO2e footprint meter */}
        <rect
          x="382"
          y="64"
          width="152"
          height="172"
          rx="10"
          fill={
            converted
              ? "color-mix(in oklab, var(--accent-btn) 16%, var(--bg))"
              : "var(--bg)"
          }
          stroke={converted ? "var(--accent-btn)" : "var(--rule-strong)"}
          strokeWidth="2"
        />
        <text
          x="458"
          y="96"
          textAnchor="middle"
          fill="var(--muted)"
          fontSize="11"
          style={{ fontFamily: "var(--font-mono)" }}
        >
          COMMON UNIT
        </text>
        <text
          x="458"
          y="134"
          textAnchor="middle"
          fill="var(--ink)"
          fontSize="24"
          style={{ fontFamily: "var(--font-serif)" }}
        >
          Tonnes of CO₂e
        </text>
        <text
          x="458"
          y="162"
          textAnchor="middle"
          fill="var(--ink)"
          fontSize="12"
          style={{ fontFamily: "var(--font-sans)" }}
        >
          Carbon dioxide
        </text>
        <text
          x="458"
          y="179"
          textAnchor="middle"
          fill="var(--ink)"
          fontSize="12"
          style={{ fontFamily: "var(--font-sans)" }}
        >
          equivalent
        </text>
        <text
          x="458"
          y="212"
          textAnchor="middle"
          fill="var(--accent-ink)"
          fontSize="11"
          fontWeight="600"
          style={{ fontFamily: "var(--font-mono)" }}
        >
          Total for {scope}
        </text>
      </svg>
    </VisualFrame>
  );
}

function Env01Scene4({ passageCode, scene, totalScenes, accentColor }: SceneVisualRendererProps) {
  const playback = useScenePlayback({ durationMs: 5200 });
  const [savePower, setSavePower] = useState(false);
  const [cleanTransit, setCleanTransit] = useState(false);
  const [cutFoodWaste, setCutFoodWaste] = useState(false);

  const actionsTaken = Number(savePower) + Number(cleanTransit) + Number(cutFoodWaste);

  const directionLabel =
    actionsTaken === 0
      ? "Higher daily emissions"
      : actionsTaken === 1
        ? "Moving lower (1 of 3 switches)"
        : actionsTaken === 2
          ? "Moving lower (2 of 3 switches)"
          : "Significantly lower daily emissions ↓";

  return (
    <VisualFrame
      passageCode={passageCode}
      scene={scene}
      totalScenes={totalScenes}
      accentColor={accentColor}
      stageLabel="Carbon town"
      notToScale
      srDescription="Three daily household switches for electricity, transport, and food waste on an isometric town block showing qualitative direction of emission change without invented numbers."
      liveAnnouncement={`Switches active: ${actionsTaken} of 3. ${directionLabel}.`}
      whatToNotice="Turning off unused appliances, choosing transit/walking/cycling over individual cars, and preventing landfill food waste each push daily emissions downward."
      isPlaying={playback.isPlaying}
      progress={playback.progress}
      onTogglePlay={playback.togglePlay}
      onReplay={playback.replay}
      controls={
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Daily emission switches">
          <button
            type="button"
            aria-pressed={savePower}
            onClick={() => setSavePower((v) => !v)}
            className={[
              "min-h-9 rounded-full border px-3.5 py-1.5 font-mono text-xs transition-colors",
              savePower
                ? "border-ink bg-ink text-bg"
                : "border-rule-strong bg-panel text-ink hover:border-ink",
            ].join(" ")}
          >
            Power: {savePower ? "Unused appliances OFF ↓" : "Unused appliances ON"}
          </button>
          <button
            type="button"
            aria-pressed={cleanTransit}
            onClick={() => setCleanTransit((v) => !v)}
            className={[
              "min-h-9 rounded-full border px-3.5 py-1.5 font-mono text-xs transition-colors",
              cleanTransit
                ? "border-ink bg-ink text-bg"
                : "border-rule-strong bg-panel text-ink hover:border-ink",
            ].join(" ")}
          >
            Transport: {cleanTransit ? "Transit / walk / cycle ↓" : "Individual car"}
          </button>
          <button
            type="button"
            aria-pressed={cutFoodWaste}
            onClick={() => setCutFoodWaste((v) => !v)}
            className={[
              "min-h-9 rounded-full border px-3.5 py-1.5 font-mono text-xs transition-colors",
              cutFoodWaste
                ? "border-ink bg-ink text-bg"
                : "border-rule-strong bg-panel text-ink hover:border-ink",
            ].join(" ")}
          >
            Food: {cutFoodWaste ? "Avoid landfill waste ↓" : "Wasted food → methane"}
          </button>
        </div>
      }
    >
      <svg
        viewBox="0 0 560 295"
        role="img"
        aria-label="Three isometric daily activity cards for home electricity, transport, and food choices showing direction of emissions"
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

        {[
          {
            title: "1. Home Electricity",
            active: savePower,
            highText: "Fossil-fuel power + unused appliances",
            lowText: "Unused appliances turned off",
            x: 24,
          },
          {
            title: "2. Transportation",
            active: cleanTransit,
            highText: "Individual cars",
            lowText: "Public transit, walking, or cycling",
            x: 198,
          },
          {
            title: "3. Food Choices",
            active: cutFoodWaste,
            highText: "Food energy + landfill methane",
            lowText: "Mindful food & less landfill waste",
            x: 372,
          },
        ].map((card, i) => (
          <g key={i}>
            <rect
              x={card.x}
              y="30"
              width="164"
              height="180"
              rx="10"
              fill={
                card.active
                  ? "color-mix(in oklab, #3b7a57 16%, var(--bg))"
                  : "var(--bg)"
              }
              stroke={card.active ? "#3b7a57" : "var(--rule-strong)"}
              strokeWidth={card.active ? "2" : "1.3"}
            />
            <text
              x={card.x + 82}
              y="56"
              textAnchor="middle"
              fill="var(--ink)"
              fontSize="13.5"
              fontWeight="600"
              style={{ fontFamily: "var(--font-sans)" }}
            >
              {card.title}
            </text>

            {/* Direction badge */}
            <circle
              cx={card.x + 82}
              cy="108"
              r="24"
              fill="var(--panel)"
              stroke={card.active ? "#3b7a57" : "var(--accent-btn)"}
              strokeWidth="2"
            />
            <text
              x={card.x + 82}
              y="115"
              textAnchor="middle"
              fill={card.active ? "#3b7a57" : "var(--accent-ink)"}
              fontSize="20"
              fontWeight="700"
              style={{ fontFamily: "var(--font-mono)" }}
            >
              {card.active ? "↓" : "↑"}
            </text>

            <text
              x={card.x + 82}
              y="158"
              textAnchor="middle"
              fill="var(--ink)"
              fontSize="11.5"
              style={{ fontFamily: "var(--font-sans)" }}
            >
              {card.active ? card.lowText : card.highText}
            </text>
            <text
              x={card.x + 82}
              y="192"
              textAnchor="middle"
              fill="var(--muted)"
              fontSize="10.5"
              style={{ fontFamily: "var(--font-mono)" }}
            >
              {card.active ? "LOWER DIRECTION" : "HIGHER DIRECTION"}
            </text>
          </g>
        ))}

        {/* Qualitative direction gauge (no numbers) */}
        <rect
          x="24"
          y="226"
          width="512"
          height="44"
          rx="10"
          fill="var(--bg)"
          stroke="var(--rule-strong)"
          strokeWidth="1.3"
        />
        <text
          x="42"
          y="253"
          fill="var(--ink)"
          fontSize="13.5"
          fontWeight="600"
          style={{ fontFamily: "var(--font-sans)" }}
        >
          Footprint direction: {directionLabel}
        </text>
      </svg>
    </VisualFrame>
  );
}

type CommunityScale = 1 | 2 | 3;

function Env01Scene5({ passageCode, scene, totalScenes, accentColor }: SceneVisualRendererProps) {
  const playback = useScenePlayback({ durationMs: 5600 });
  const [manualScale, setManualScale] = useState<CommunityScale | null>(null);

  const autoScale: CommunityScale =
    playback.progress < 0.34 ? 1 : playback.progress < 0.68 ? 2 : 3;
  const scale: CommunityScale = playback.isPlaying
    ? autoScale
    : (manualScale ?? (playback.progress > 0 ? autoScale : 1));

  return (
    <VisualFrame
      passageCode={passageCode}
      scene={scene}
      totalScenes={totalScenes}
      accentColor={accentColor}
      stageLabel="Carbon town"
      notToScale
      srDescription="Isometric community combining household choices with wind, solar, and biogas technology, showing qualitative downward direction in the community carbon footprint."
      liveAnnouncement={
        scale === 1
          ? "One household acting alone: small directional shift."
          : scale === 2
            ? "Several households adopting solar and biogas: noticeable community shift downward."
            : "Whole community + wind, solar, and biogas: collective choices significantly lower the community footprint."
      }
      whatToNotice="No single solution works alone, but sustainable technology (wind, solar, biogas) plus collective household choices significantly lowers a community's footprint."
      isPlaying={playback.isPlaying}
      progress={playback.progress}
      onTogglePlay={() => {
        setManualScale(null);
        playback.togglePlay();
      }}
      onReplay={() => {
        setManualScale(null);
        playback.replay();
      }}
      controls={
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Collective participation level">
          {[
            { id: 1 as const, label: "1. Single household" },
            { id: 2 as const, label: "2. Neighbours joining" },
            { id: 3 as const, label: "3. Community + wind, solar & biogas" },
          ].map((btn) => (
            <button
              key={btn.id}
              type="button"
              aria-pressed={scale === btn.id}
              onClick={() => {
                setManualScale(btn.id);
                playback.setManualProgress(btn.id === 1 ? 0.15 : btn.id === 2 ? 0.5 : 0.9);
              }}
              className={[
                "min-h-9 rounded-full border px-3.5 py-1.5 font-mono text-xs transition-colors",
                scale === btn.id
                  ? "border-ink bg-ink text-bg"
                  : "border-rule-strong bg-panel text-ink hover:border-ink",
              ].join(" ")}
            >
              {btn.label}
            </button>
          ))}
        </div>
      }
    >
      <svg
        viewBox="0 0 560 300"
        role="img"
        aria-label="Isometric community town adopting solar panels, wind turbines, biogas, and collective household habits"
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

        <IsoGroundTile cx={230} cy={204} rx={182} ry={58} />

        {/* Houses adopting solar as collective participation grows */}
        <IsoHouse x={148} y={194} solar={scale >= 1} />
        <IsoHouse x={206} y={178} solar={scale >= 2} />
        <IsoHouse x={264} y={194} solar={scale >= 2} />
        <IsoHouse x={206} y={214} solar={scale >= 3} />
        <IsoTree x={108} y={204} />
        <IsoTree x={316} y={210} />

        {/* Wind turbine (appears at scale >= 2) */}
        {scale >= 2 ? (
          <g transform="translate(332, 162)">
            <line x1="0" y1="0" x2="0" y2="38" stroke="var(--ink)" strokeWidth="2.4" />
            <circle cx="0" cy="0" r="3" fill="var(--ink)" />
            <line x1="0" y1="0" x2="0" y2="-18" stroke="var(--ink)" strokeWidth="2" />
            <line x1="0" y1="0" x2="15" y2="10" stroke="var(--ink)" strokeWidth="2" />
            <line x1="0" y1="0" x2="-15" y2="10" stroke="var(--ink)" strokeWidth="2" />
            <text x="0" y="-24" textAnchor="middle" fill="var(--ink)" fontSize="11" fontWeight="600">
              Wind
            </text>
          </g>
        ) : null}

        {/* Biogas dome (appears at scale === 3) */}
        {scale === 3 ? (
          <g transform="translate(132, 160)">
            <path
              d="M -16 14 A 16 14 0 0 1 16 14 Z"
              fill="color-mix(in oklab, #3b7a57 38%, var(--panel))"
              stroke="var(--ink)"
              strokeWidth="1.5"
            />
            <text x="0" y="-4" textAnchor="middle" fill="var(--ink)" fontSize="11" fontWeight="600">
              Biogas
            </text>
          </g>
        ) : null}

        <text x="206" y="148" textAnchor="middle" fill="var(--ink)" fontSize="11" fontWeight="600">
          {scale >= 2 ? "Solar roofs" : "1 solar roof"}
        </text>

        {/* Right qualitative community footprint indicator (direction only, no numbers) */}
        <rect
          x="426"
          y="42"
          width="110"
          height="216"
          rx="10"
          fill="var(--bg)"
          stroke="var(--rule-strong)"
          strokeWidth="1.4"
        />
        <text
          x="481"
          y="66"
          textAnchor="middle"
          fill="var(--muted)"
          fontSize="10.5"
          style={{ fontFamily: "var(--font-mono)" }}
        >
          COMMUNITY
        </text>
        <text
          x="481"
          y="80"
          textAnchor="middle"
          fill="var(--muted)"
          fontSize="10.5"
          style={{ fontFamily: "var(--font-mono)" }}
        >
          FOOTPRINT
        </text>

        {/* Qualitative bar height (no numeric labels) */}
        <rect
          x="461"
          y="96"
          width="40"
          height="118"
          rx="8"
          fill="var(--panel)"
          stroke="var(--ink)"
          strokeWidth="1.4"
        />
        <rect
          x="463"
          y={scale === 1 ? 116 : scale === 2 ? 150 : 182}
          width="36"
          height={scale === 1 ? 96 : scale === 2 ? 62 : 30}
          rx="6"
          fill={scale === 3 ? "#3b7a57" : "var(--accent-btn)"}
        />
        <text
          x="481"
          y="238"
          textAnchor="middle"
          fill="var(--ink)"
          fontSize="12"
          fontWeight="600"
          style={{ fontFamily: "var(--font-mono)" }}
        >
          {scale === 1 ? "Slightly ↓" : scale === 2 ? "Lower ↓↓" : "Much lower ↓↓↓"}
        </text>
      </svg>
    </VisualFrame>
  );
}

export const ENV01Visual = createLessonVisual({
  1: Env01Scene1,
  2: Env01Scene2,
  3: Env01Scene3,
  4: Env01Scene4,
  5: Env01Scene5,
});

export default ENV01Visual;
