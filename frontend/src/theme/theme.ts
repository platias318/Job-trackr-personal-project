import { alpha, createTheme, type PaletteMode } from "@mui/material/styles";

/**
 * The navbar is a constant ink surface in both themes. Keeping its colours in
 * one place stops the bar from drifting back to the theme's text colour.
 */
export const NAVBAR = {
  light: {
    background: "#0b1a33",
    foreground: "#e9effa",
    hover: "#ffffff",
    accent: "#f08a4b",
    lineFrom: "#2f5fe0",
    lineTo: "#f08a4b",
  },
  dark: {
    background: "#101c36",
    foreground: "#e9effa",
    hover: "#ffffff",
    accent: "#f6a876",
    lineFrom: "#6c8cf5",
    lineTo: "#f6a876",
  },
} as const;

const palettes = {
  light: {
    primary: {
      main: "#2f5fe0",
      light: "#6c8cf5",
      dark: "#1f44b8",
      contrastText: "#ffffff",
    },
    secondary: {
      main: "#f08a4b",
      light: "#f6a876",
      dark: "#d9702f",
      contrastText: "#0b1a33",
    },
    background: {
      default: "#f2f5fc",
      paper: "#ffffff",
    },
    text: {
      primary: "#0b1a33",
      secondary: "#46536b",
      disabled: "#93a0b5",
    },
    divider: "#dce4f2",
  },
  dark: {
    primary: {
      main: "#6c8cf5",
      light: "#94acff",
      dark: "#2f5fe0",
      contrastText: "#0a1224",
    },
    secondary: {
      main: "#f6a876",
      light: "#ffc29a",
      dark: "#f08a4b",
      contrastText: "#0a1224",
    },
    background: {
      default: "#0a1224",
      paper: "#16213a",
    },
    text: {
      primary: "#e9effa",
      secondary: "#9aa7bf",
      disabled: "#5a6784",
    },
    divider: "#26334f",
  },
} as const;

export const getTheme = (isDark: boolean) => {
  const mode: PaletteMode = isDark ? "dark" : "light";
  const tone = palettes[mode];
  const navbar = NAVBAR[mode];

  return createTheme({
    palette: {
      mode,
      primary: { ...tone.primary },
      secondary: { ...tone.secondary },
      background: { ...tone.background },
      text: { ...tone.text },
      divider: tone.divider,
      error: {
        main: "#ef4444",
        light: "#fca5a5",
        dark: "#dc2626",
      },
      warning: {
        main: "#f59e0b",
        light: "#fcd34d",
        dark: "#d97706",
      },
      success: {
        main: "#10b981",
        light: "#6ee7b7",
        dark: "#059669",
      },
      info: {
        main: "#3b82f6",
        light: "#93c5fd",
        dark: "#2563eb",
      },
      action: {
        hover: alpha(tone.primary.main, mode === "dark" ? 0.14 : 0.07),
        selected: alpha(tone.primary.main, mode === "dark" ? 0.22 : 0.1),
      },
    },
    typography: {
      fontFamily:
        '"Inter", "Roboto", "Helvetica Neue", "Segoe UI", sans-serif',
      h1: { fontWeight: 700, letterSpacing: "-0.02em" },
      h2: { fontWeight: 700, letterSpacing: "-0.02em" },
      h3: { fontWeight: 600, letterSpacing: "-0.015em" },
      h4: { fontWeight: 600, letterSpacing: "-0.015em" },
      h5: { fontWeight: 600 },
      h6: { fontWeight: 600 },
      button: { fontWeight: 600 },
    },
    shape: {
      borderRadius: 10,
    },
    components: {
      MuiCard: {
        styleOverrides: {
          root: {
            backgroundImage: "none",
            borderColor: tone.divider,
          },
        },
      },
      MuiButton: {
        styleOverrides: {
          root: {
            textTransform: "none",
            fontWeight: 600,
            borderRadius: 10,
          },
          contained: {
            boxShadow: `0 10px 24px -14px ${alpha(tone.primary.main, 0.9)}`,
            "&:hover": {
              boxShadow: `0 14px 28px -14px ${alpha(tone.primary.main, 1)}`,
            },
          },
        },
      },
      MuiChip: {
        styleOverrides: {
          root: {
            fontWeight: 600,
          },
        },
      },
      MuiTableCell: {
        styleOverrides: {
          root: {
            borderColor: tone.divider,
          },
        },
      },
      MuiOutlinedInput: {
        styleOverrides: {
          root: {
            backgroundColor: tone.background.paper,
            "& .MuiOutlinedInput-notchedOutline": {
              borderColor: tone.divider,
              transition: "border-color 140ms ease, box-shadow 140ms ease",
            },
            "&:hover .MuiOutlinedInput-notchedOutline": {
              borderColor: alpha(tone.primary.main, 0.5),
            },
            "&.Mui-focused .MuiOutlinedInput-notchedOutline": {
              borderWidth: 1,
              borderColor: tone.primary.main,
              boxShadow: `0 0 0 3px ${alpha(tone.primary.main, 0.16)}`,
            },
          },
        },
      },
      MuiDivider: {
        styleOverrides: {
          root: {
            borderColor: tone.divider,
          },
        },
      },
      MuiPaper: {
        styleOverrides: {
          root: {
            backgroundImage: "none",
          },
        },
      },
      MuiLink: {
        styleOverrides: {
          root: {
            textUnderlineOffset: "3px",
          },
        },
      },
      MuiTooltip: {
        styleOverrides: {
          tooltip: {
            backgroundColor: navbar.background,
            color: navbar.foreground,
            fontSize: "0.75rem",
            fontWeight: 500,
          },
        },
      },
    },
  });
};
