"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { useEdgeDrag } from "@/lib/use-edge-drag";

type TrackMode = "landing" | "lesson";

const TRACKS: Record<TrackMode, { src: string; label: string; volume: number }> = {
  landing: {
    src: "/audio/landing-bgm.mp3",
    label: "Library Ambience",
    volume: 0.28,
  },
  lesson: {
    src: "/audio/lesson-bgm.mp3",
    label: "Study Focus",
    volume: 0.18,
  },
};

const DUCK_MULTIPLIER = 0.2; // Lowers BGM to 20% while narration/video plays
const STORAGE_KEY = "mindshelf_bgm_enabled";
const POSITION_KEY = "mindshelf_bgm_position";
const BOTTOM_RIGHT = { x: 1, y: 1 };

export function BackgroundAudio() {
  const pathname = usePathname();
  const mode: TrackMode = pathname?.startsWith("/read/") ? "lesson" : "landing";

  const { phase, dragProps } = useEdgeDrag(POSITION_KEY, BOTTOM_RIGHT);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const fadeTimerRef = useRef<number | null>(null);
  const currentModeRef = useRef<TrackMode | null>(null);
  const activeMediaRef = useRef<Set<HTMLMediaElement>>(new Set());

  const [enabled, setEnabled] = useState<boolean>(false);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [needsInteraction, setNeedsInteraction] = useState<boolean>(false);
  const [isDucked, setIsDucked] = useState<boolean>(false);

  const getTargetVolume = (trackMode: TrackMode, ducked: boolean) => {
    const base = TRACKS[trackMode].volume;
    return ducked ? base * DUCK_MULTIPLIER : base;
  };

  // Load saved mute preference
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved === "false") setEnabled(false);
    } catch {}
  }, []);

  // Smooth volume fade helper
  const fadeVolume = (
    audio: HTMLAudioElement,
    target: number,
    durationMs = 500,
    onDone?: () => void,
  ) => {
    if (fadeTimerRef.current) window.clearInterval(fadeTimerRef.current);
    const start = audio.volume;
    const steps = 15;
    const stepTime = durationMs / steps;
    let currentStep = 0;

    fadeTimerRef.current = window.setInterval(() => {
      currentStep += 1;
      const ratio = Math.min(1, currentStep / steps);
      audio.volume = Math.max(0, Math.min(1, start + (target - start) * ratio));
      if (ratio >= 1) {
        if (fadeTimerRef.current) window.clearInterval(fadeTimerRef.current);
        fadeTimerRef.current = null;
        onDone?.();
      }
    }, stepTime);
  };

  // Auto-duck whenever any other <audio> or <video> element plays
  useEffect(() => {
    const syncDuckedState = () => {
      for (const el of Array.from(activeMediaRef.current)) {
        if (!el.isConnected || el.paused || el.ended) {
          activeMediaRef.current.delete(el);
        }
      }
      setIsDucked(activeMediaRef.current.size > 0);
    };

    const handleMediaPlay = (event: Event) => {
      const target = event.target;
      if (
        target instanceof HTMLMediaElement &&
        target !== audioRef.current
      ) {
        activeMediaRef.current.add(target);
        syncDuckedState();
      }
    };

    const handleMediaStop = (event: Event) => {
      const target = event.target;
      if (
        target instanceof HTMLMediaElement &&
        target !== audioRef.current
      ) {
        activeMediaRef.current.delete(target);
        syncDuckedState();
      }
    };

    // Capture phase (true) is required because play/pause/ended do not bubble
    document.addEventListener("play", handleMediaPlay, true);
    document.addEventListener("pause", handleMediaStop, true);
    document.addEventListener("ended", handleMediaStop, true);

    return () => {
      document.removeEventListener("play", handleMediaPlay, true);
      document.removeEventListener("pause", handleMediaStop, true);
      document.removeEventListener("ended", handleMediaStop, true);
    };
  }, []);

  // Reset ducking when navigating to a different page
  useEffect(() => {
    activeMediaRef.current.clear();
    setIsDucked(false);
  }, [pathname]);

  // Apply ducking fade smoothly while BGM is playing
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !enabled || audio.paused) return;
    fadeVolume(audio, getTargetVolume(mode, isDucked), isDucked ? 250 : 600);
  }, [isDucked, mode, enabled]);

  // Switch tracks & play/pause on route or toggle change
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const track = TRACKS[mode];

    if (!enabled) {
      fadeVolume(audio, 0, 350, () => {
        audio.pause();
        setIsPlaying(false);
      });
      return;
    }

    const startTrack = () => {
      if (currentModeRef.current !== mode) {
        currentModeRef.current = mode;
        audio.src = track.src;
        audio.loop = true;
        audio.volume = 0;
      }

      audio
        .play()
        .then(() => {
          setIsPlaying(true);
          setNeedsInteraction(false);
          fadeVolume(audio, getTargetVolume(mode, isDucked), 700);
        })
        .catch(() => {
          setIsPlaying(false);
          setNeedsInteraction(true);
        });
    };

    if (!audio.paused && currentModeRef.current && currentModeRef.current !== mode) {
      fadeVolume(audio, 0, 400, startTrack);
    } else {
      startTrack();
    }
  }, [mode, enabled]);

  // Unlock autoplay on first user interaction
  useEffect(() => {
    if (!needsInteraction || !enabled) return;

    const unlock = () => {
      const audio = audioRef.current;
      if (!audio) return;
      audio.volume = 0;
      audio
        .play()
        .then(() => {
          setIsPlaying(true);
          setNeedsInteraction(false);
          fadeVolume(audio, getTargetVolume(mode, isDucked), 700);
        })
        .catch(() => {});
    };

    window.addEventListener("pointerdown", unlock, { once: true });
    window.addEventListener("keydown", unlock, { once: true });
    return () => {
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
    };
  }, [needsInteraction, enabled, mode, isDucked]);

  const toggleAudio = () => {
    const audio = audioRef.current;

    if (enabled && needsInteraction && audio) {
      const track = TRACKS[mode];
      if (!audio.src) {
        audio.src = track.src;
        audio.loop = true;
      }
      audio.volume = 0;
      audio
        .play()
        .then(() => {
          setIsPlaying(true);
          setNeedsInteraction(false);
          fadeVolume(audio, getTargetVolume(mode, isDucked), 500);
        })
        .catch((err) => console.error("Audio play error:", err));
      return;
    }

    const next = !enabled;
    setEnabled(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, String(next));
    } catch {}
  };

  return (
    <>
      <audio ref={audioRef} preload="auto" />
      <button
        type="button"
        {...dragProps}
        onClick={toggleAudio}
        aria-pressed={enabled && isPlaying}
        aria-label={enabled ? "Mute background music" : "Play background music"}
        title={enabled ? `Playing: ${TRACKS[mode].label}` : "Enable background music"}
        className={`fixed z-50 inline-flex w-max touch-none select-none items-center gap-2 rounded-full border border-rule-strong bg-panel/90 px-3.5 py-2 text-xs font-medium text-ink shadow-lg backdrop-blur-md hover:border-ink ${
          phase === "dragging"
            ? "cursor-grabbing"
            : phase === "settling"
              ? "cursor-grab transition-[left,top,translate,border-color] duration-200 ease-out motion-reduce:transition-none"
              : "cursor-grab transition-colors"
        }`}
      >
        <span aria-hidden="true">{enabled && isPlaying ? (isDucked ? "🔉" : "🔊") : "🔇"}</span>
        <span className="hidden sm:inline">
          {enabled
            ? needsInteraction
              ? "Click to play"
              : isDucked
                ? `${TRACKS[mode].label} (Ducked)`
                : TRACKS[mode].label
            : "Music: Off"}
        </span>
      </button>
    </>
  );
}
