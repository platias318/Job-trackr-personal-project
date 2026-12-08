import { createContext } from "react";

import type { AccentPreset, ThemeMode } from "@/types/appearance.types";

interface IProps {
  mode: ThemeMode;
  setMode: (mode: ThemeMode) => void;
  accent: AccentPreset;
  setAccent: (accent: AccentPreset) => void;
  resolvedMode: "light" | "dark";
  isDark: boolean;
  toggleTheme: () => void;
  resetAppearance: () => void;
}

export const ThemeContext = createContext<IProps>({
  mode: "dark",
  setMode: () => {},
  accent: "indigo",
  setAccent: () => {},
  resolvedMode: "dark",
  isDark: true,
  toggleTheme: () => {},
  resetAppearance: () => {},
});
