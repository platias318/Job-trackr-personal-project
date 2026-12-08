export const THEME_MODES = ["light", "dark", "system"] as const;
export type ThemeMode = (typeof THEME_MODES)[number];

export const ACCENT_PRESETS = [
  "indigo",
  "emerald",
  "rose",
  "amber",
  "sky",
] as const;
export type AccentPreset = (typeof ACCENT_PRESETS)[number];

export interface AppearancePrefs {
  mode: ThemeMode;
  accent: AccentPreset;
}

export const APPEARANCE_STORAGE_KEY = "appearance";
export const LEGACY_THEME_STORAGE_KEY = "theme";

// Dark is the default so first-time visitors get the intended look without
// first having to pick a mode. A stored preference always wins.
export const DEFAULT_APPEARANCE: AppearancePrefs = {
  mode: "dark",
  accent: "indigo",
};

export const isThemeMode = (value: unknown): value is ThemeMode =>
  THEME_MODES.includes(value as ThemeMode);

export const isAccentPreset = (value: unknown): value is AccentPreset =>
  ACCENT_PRESETS.includes(value as AccentPreset);
