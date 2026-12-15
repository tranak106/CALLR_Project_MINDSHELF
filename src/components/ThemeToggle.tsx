"use client";

import { useEffect, useState } from "react";
import { applyTheme, nextTheme, readTheme, type ThemePreference } from "@/lib/theme";

const LABEL: Record<ThemePreference, string> = {
  system: "Auto",
  light: "Light",
  dark: "Dark",
};

/** Cycles Auto (OS setting) → Light → Dark. */
export function ThemeToggle() {
  const [pref, setPref] = useState<ThemePreference | null>(null);

  useEffect(() => {
    // localStorage is only available after hydration.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPref(readTheme());
  }, []);

  const current = pref ?? "system";
  const upcoming = nextTheme(current);

  return (
    <button
      type="button"
      onClick={() => {
        applyTheme(upcoming);
        setPref(upcoming);
      }}
      className="label rounded-full px-3 py-2 hover:text-ink transition-colors"
      aria-label={`Colour theme: ${LABEL[current]}. Switch to ${LABEL[upcoming]}.`}
    >
      <span aria-hidden="true">◐ </span>
      <span suppressHydrationWarning>{LABEL[current]}</span>
    </button>
  );
}
