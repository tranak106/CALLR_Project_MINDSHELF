export const THEME_STORAGE_KEY = "rr-theme";

/** "system" means: follow prefers-color-scheme (no data-theme attribute). */
export type ThemePreference = "system" | "light" | "dark";

export function applyTheme(pref: ThemePreference) {
  const root = document.documentElement;
  if (pref === "system") {
    delete root.dataset.theme;
    localStorage.removeItem(THEME_STORAGE_KEY);
  } else {
    root.dataset.theme = pref;
    localStorage.setItem(THEME_STORAGE_KEY, pref);
  }
}

export function readTheme(): ThemePreference {
  try {
    const t = localStorage.getItem(THEME_STORAGE_KEY);
    return t === "light" || t === "dark" ? t : "system";
  } catch {
    return "system";
  }
}

export function nextTheme(pref: ThemePreference): ThemePreference {
  return pref === "system" ? "light" : pref === "light" ? "dark" : "system";
}
