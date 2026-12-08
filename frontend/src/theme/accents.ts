import type { PaletteColorOptions } from "@mui/material/styles";

import type { AccentPreset } from "@/types/appearance.types";

interface AccentPalette {
  primary: PaletteColorOptions;
  secondary: PaletteColorOptions;
}

// Main shades are chosen so text on a filled button keeps at least ~4.5:1
// contrast (amber needs dark text), in both light and dark mode.
export const ACCENT_PALETTES: Record<AccentPreset, AccentPalette> = {
  indigo: {
    primary: {
      main: "#6366f1",
      light: "#818cf8",
      dark: "#4f46e5",
      contrastText: "#ffffff",
    },
    secondary: {
      main: "#ec4899",
      light: "#f472b6",
      dark: "#db2777",
      contrastText: "#ffffff",
    },
  },
  emerald: {
    primary: {
      main: "#047857",
      light: "#10b981",
      dark: "#065f46",
      contrastText: "#ffffff",
    },
    secondary: {
      main: "#0f766e",
      light: "#2dd4bf",
      dark: "#115e59",
      contrastText: "#ffffff",
    },
  },
  rose: {
    primary: {
      main: "#e11d48",
      light: "#fb7185",
      dark: "#be123c",
      contrastText: "#ffffff",
    },
    secondary: {
      main: "#c2410c",
      light: "#fb923c",
      dark: "#9a3412",
      contrastText: "#ffffff",
    },
  },
  amber: {
    primary: {
      main: "#f59e0b",
      light: "#fbbf24",
      dark: "#d97706",
      contrastText: "#451a03",
    },
    secondary: {
      main: "#dc2626",
      light: "#f87171",
      dark: "#b91c1c",
      contrastText: "#ffffff",
    },
  },
  sky: {
    primary: {
      main: "#0369a1",
      light: "#0ea5e9",
      dark: "#075985",
      contrastText: "#ffffff",
    },
    secondary: {
      main: "#7c3aed",
      light: "#a78bfa",
      dark: "#6d28d9",
      contrastText: "#ffffff",
    },
  },
};
