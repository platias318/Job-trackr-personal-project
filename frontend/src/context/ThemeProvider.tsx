import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";

import {
  ACCENT_PRESETS,
  type AccentPreset,
  APPEARANCE_STORAGE_KEY,
  type AppearancePrefs,
  DEFAULT_APPEARANCE,
  LEGACY_THEME_STORAGE_KEY,
  THEME_MODES,
  type ThemeMode,
} from "@/types/appearance.types";

import { ThemeContext } from "./ThemeContext";

const SYSTEM_QUERY = "(prefers-color-scheme: dark)";
const DARK_THEME_COLOR = "#0f172a";
const LIGHT_THEME_COLOR = "#f8fafc";

const isThemeMode = (value: unknown): value is ThemeMode =>
  THEME_MODES.includes(value as ThemeMode);

const isAccentPreset = (value: unknown): value is AccentPreset =>
  ACCENT_PRESETS.includes(value as AccentPreset);

const readStoredAppearance = (): AppearancePrefs => {
  try {
    const raw = localStorage.getItem(APPEARANCE_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<AppearancePrefs>;
      return {
        mode: isThemeMode(parsed.mode) ? parsed.mode : DEFAULT_APPEARANCE.mode,
        accent: isAccentPreset(parsed.accent)
          ? parsed.accent
          : DEFAULT_APPEARANCE.accent,
      };
    }

    // Migrate the old binary preference. When it is missing we keep the
    // default (dark), which matches the pre-paint styles in index.html.
    if (localStorage.getItem(LEGACY_THEME_STORAGE_KEY) === "light") {
      return { ...DEFAULT_APPEARANCE, mode: "light" };
    }
  } catch {
    // Malformed JSON or unavailable storage: fall back to the defaults.
  }

  return DEFAULT_APPEARANCE;
};

const getSystemSnapshot = () =>
  typeof window.matchMedia === "function" &&
  window.matchMedia(SYSTEM_QUERY).matches;

const subscribeToSystem = (onChange: () => void) => {
  if (typeof window.matchMedia !== "function") return () => {};

  const media = window.matchMedia(SYSTEM_QUERY);
  media.addEventListener("change", onChange);

  return () => media.removeEventListener("change", onChange);
};

export const ThemeProvider = ({ children }: { children: React.ReactNode }) => {
  const [prefs, setPrefs] = useState<AppearancePrefs>(readStoredAppearance);
  const systemPrefersDark = useSyncExternalStore(
    subscribeToSystem,
    getSystemSnapshot,
    () => false,
  );

  const resolvedMode =
    prefs.mode === "system"
      ? systemPrefersDark
        ? "dark"
        : "light"
      : prefs.mode;
  const isDark = resolvedMode === "dark";

  const setMode = useCallback((mode: ThemeMode) => {
    setPrefs((prev) => ({ ...prev, mode }));
  }, []);

  const setAccent = useCallback((accent: AccentPreset) => {
    setPrefs((prev) => ({ ...prev, accent }));
  }, []);

  const toggleTheme = useCallback(() => {
    setPrefs((prev) => {
      const current =
        prev.mode === "system"
          ? systemPrefersDark
            ? "dark"
            : "light"
          : prev.mode;

      return { ...prev, mode: current === "dark" ? "light" : "dark" };
    });
  }, [systemPrefersDark]);

  const resetAppearance = useCallback(() => {
    setPrefs(DEFAULT_APPEARANCE);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(APPEARANCE_STORAGE_KEY, JSON.stringify(prefs));
      localStorage.removeItem(LEGACY_THEME_STORAGE_KEY);
    } catch {
      // Persisting is best-effort; the app still works without storage.
    }

    const root = document.documentElement;
    root.dataset.theme = resolvedMode;
    root.style.colorScheme = resolvedMode;

    const meta = document.querySelector<HTMLMetaElement>(
      'meta[name="theme-color"]',
    );
    if (meta) {
      meta.content = isDark ? DARK_THEME_COLOR : LIGHT_THEME_COLOR;
    }
  }, [prefs, resolvedMode, isDark]);

  const value = useMemo(
    () => ({
      mode: prefs.mode,
      setMode,
      accent: prefs.accent,
      setAccent,
      resolvedMode,
      isDark,
      toggleTheme,
      resetAppearance,
    }),
    [
      prefs.mode,
      prefs.accent,
      setMode,
      setAccent,
      resolvedMode,
      isDark,
      toggleTheme,
      resetAppearance,
    ],
  );

  return <ThemeContext value={value}>{children}</ThemeContext>;
};
