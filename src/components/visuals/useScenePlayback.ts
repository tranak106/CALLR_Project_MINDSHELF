"use client";

import { useCallback, useEffect, useRef, useState } from "react";

const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

/**
 * Reads `prefers-reduced-motion: reduce` strictly inside `useEffect`
 * so SSR HTML and the initial hydrated render always match (`false`).
 */
export function usePrefersReducedMotion(): boolean {
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
      return;
    }

    const mediaQuery = window.matchMedia(REDUCED_MOTION_QUERY);
    const syncPreference = () => setReducedMotion(mediaQuery.matches);
    syncPreference();

    mediaQuery.addEventListener("change", syncPreference);
    return () => mediaQuery.removeEventListener("change", syncPreference);
  }, []);

  return reducedMotion;
}

export interface UseScenePlaybackOptions {
  /** Full timeline duration in milliseconds when playing continuously. Defaults to `6000`. */
  durationMs?: number;
  /** Whether continuous playback loops back to `0` at the end. Defaults to `false`. */
  loop?: boolean;
  /** Number of discrete keyframe steps used when `prefers-reduced-motion` is active. Defaults to `4`. */
  discreteSteps?: number;
  /** Interval in ms between discrete steps when a reduced-motion learner presses Play. Defaults to `900`. */
  discreteStepMs?: number;
}

export interface ScenePlaybackState {
  /** Normalized progress from `0` to `1`. */
  progress: number;
  /** Whether playback is actively advancing. */
  isPlaying: boolean;
  /** Hydration-safe `prefers-reduced-motion` flag (`false` during SSR and first render). */
  reducedMotion: boolean;
  play: () => void;
  pause: () => void;
  togglePlay: () => void;
  replay: () => void;
  /** Sets manual progress (`0..1`) and pauses automatic playback so interactive controls never fight the timer. */
  setManualProgress: (value: number) => void;
}

function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(1, Math.max(0, value));
}

/**
 * Shared Play / Pause / Replay timeline controller for scene visuals.
 * Avoids hydration mismatches by starting paused at `progress = 0` and checking
 * `window.matchMedia('(prefers-reduced-motion: reduce)')` only inside `useEffect`.
 */
export function useScenePlayback({
  durationMs = 6000,
  loop = false,
  discreteSteps = 4,
  discreteStepMs = 900,
}: UseScenePlaybackOptions = {}): ScenePlaybackState {
  const reducedMotion = usePrefersReducedMotion();
  const [progress, setProgress] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const progressRef = useRef(0);

  const commitProgress = useCallback((next: number) => {
    const clamped = clamp01(next);
    progressRef.current = clamped;
    setProgress(clamped);
  }, []);

  const pause = useCallback(() => {
    setIsPlaying(false);
  }, []);

  const play = useCallback(() => {
    if (progressRef.current >= 1) {
      commitProgress(0);
    }
    setIsPlaying(true);
  }, [commitProgress]);

  const togglePlay = useCallback(() => {
    setIsPlaying((prev) => {
      if (prev) return false;
      if (progressRef.current >= 1) {
        commitProgress(0);
      }
      return true;
    });
  }, [commitProgress]);

  const replay = useCallback(() => {
    commitProgress(0);
    setIsPlaying(true);
  }, [commitProgress]);

  const setManualProgress = useCallback(
    (value: number) => {
      setIsPlaying(false);
      commitProgress(value);
    },
    [commitProgress],
  );

  useEffect(() => {
    if (!isPlaying) return;

    const safeDuration = Math.max(300, durationMs);

    // Under prefers-reduced-motion, step cleanly across discrete milestones without 60fps tweening.
    if (reducedMotion) {
      const steps = Math.max(1, Math.round(discreteSteps));
      const stepSize = 1 / steps;
      const intervalId = window.setInterval(() => {
        const nextStep = Math.round((progressRef.current + stepSize) * steps) / steps;
        if (nextStep >= 1) {
          if (loop) {
            commitProgress(0);
          } else {
            commitProgress(1);
            setIsPlaying(false);
          }
        } else {
          commitProgress(nextStep);
        }
      }, Math.max(250, discreteStepMs));

      return () => window.clearInterval(intervalId);
    }

    let frameId = 0;
    let lastTimestamp: number | null = null;

    const tick = (timestamp: number) => {
      if (lastTimestamp === null) {
        lastTimestamp = timestamp;
      }
      const deltaMs = Math.max(0, timestamp - lastTimestamp);
      lastTimestamp = timestamp;

      const next = progressRef.current + deltaMs / safeDuration;
      if (next >= 1) {
        if (loop) {
          commitProgress(next % 1);
          frameId = window.requestAnimationFrame(tick);
        } else {
          commitProgress(1);
          setIsPlaying(false);
        }
        return;
      }

      commitProgress(next);
      frameId = window.requestAnimationFrame(tick);
    };

    frameId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(frameId);
  }, [commitProgress, discreteStepMs, discreteSteps, durationMs, isPlaying, loop, reducedMotion]);

  return {
    progress,
    isPlaying,
    reducedMotion,
    play,
    pause,
    togglePlay,
    replay,
    setManualProgress,
  };
}
