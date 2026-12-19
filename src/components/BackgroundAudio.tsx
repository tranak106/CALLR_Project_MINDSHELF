"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";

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
    volume: 0.18, // Nhỏ hơn một chút để không át nội dung đọc/học
  },
};

const STORAGE_KEY = "mindshelf_bgm_enabled";

export function BackgroundAudio() {
  const pathname = usePathname();
  const mode: TrackMode = pathname?.startsWith("/read/") ? "lesson" : "landing";

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const fadeTimerRef = useRef<number | null>(null);
  const currentModeRef = useRef<TrackMode | null>(null);

  const [enabled, setEnabled] = useState<boolean>(true);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [needsInteraction, setNeedsInteraction] = useState<boolean>(false);

  // Đọc trạng thái Bật/Tắt đã lưu
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved === "false") setEnabled(false);
    } catch {
      // Bỏ qua nếu trình duyệt chặn storage
    }
  }, []);

  // Hàm fade âm lượng mượt
  const fadeVolume = (audio: HTMLAudioElement, target: number, durationMs = 600, onDone?: () => void) => {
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

  // Chuyển bài & phát nhạc khi đổi route hoặc bật/tắt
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
          fadeVolume(audio, track.volume, 700);
        })
        .catch(() => {
          // Trình duyệt chặn autoplay trước khi người dùng tương tác
          setIsPlaying(false);
          setNeedsInteraction(true);
        });
    };

    // Nếu đang phát bài khác thì fade out rồi mới đổi bài
    if (!audio.paused && currentModeRef.current && currentModeRef.current !== mode) {
      fadeVolume(audio, 0, 400, startTrack);
    } else {
      startTrack();
    }
  }, [mode, enabled]);

  // Tự động phát ngay ở cú click/nhấn phím đầu tiên nếu bị chặn autoplay
  useEffect(() => {
    if (!needsInteraction || !enabled) return;

    const unlock = () => {
      const audio = audioRef.current;
      if (!audio) return;
      const track = TRACKS[mode];
      audio.volume = 0;
      audio
        .play()
        .then(() => {
          setIsPlaying(true);
          setNeedsInteraction(false);
          fadeVolume(audio, track.volume, 700);
        })
        .catch(() => {});
    };

    window.addEventListener("pointerdown", unlock, { once: true });
    window.addEventListener("keydown", unlock, { once: true });
    return () => {
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
    };
  }, [needsInteraction, enabled, mode]);

  const toggleAudio = () => {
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
        onClick={toggleAudio}
        aria-pressed={enabled && isPlaying}
        aria-label={enabled ? "Mute background music" : "Play background music"}
        title={enabled ? `Đang phát: ${TRACKS[mode].label}` : "Bật nhạc nền"}
        className="fixed bottom-4 right-4 z-50 inline-flex items-center gap-2 rounded-full border border-rule-strong bg-panel/90 px-3.5 py-2 text-xs font-medium text-ink shadow-lg backdrop-blur-md transition hover:border-ink"
      >
        <span aria-hidden="true">{enabled && isPlaying ? "🔊" : "🔇"}</span>
        <span className="hidden sm:inline">
          {enabled
            ? needsInteraction
              ? "Click to play"
              : TRACKS[mode].label
            : "Music: Off"}
        </span>
      </button>
    </>
  );
}
