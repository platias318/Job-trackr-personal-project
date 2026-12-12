import { alpha, type SxProps, type Theme } from "@mui/material";

import { NAVBAR } from "@/theme/theme";

export interface ITourRect {
  top: number;
  left: number;
  width: number;
  height: number;
}

export interface ITourCardBox {
  top?: number;
  bottom?: number;
  left: number;
  right?: number;
  width?: number;
}

// Ink reads heavier on a light page, so the dark scrim can be lighter.
const SCRIM_OPACITY = { light: 0.65, dark: 0.78 } as const;

const fadeIn = {
  animation: "tourFadeIn 120ms ease-out",
  "@keyframes tourFadeIn": {
    from: { opacity: 0 },
    to: { opacity: 1 },
  },
  "@media (prefers-reduced-motion: reduce)": { animation: "none" },
};

interface ITourStyles {
  blocker: SxProps<Theme>;
  spotlight: (rect: ITourRect) => SxProps<Theme>;
  card: (box: ITourCardBox) => SxProps<Theme>;
  header: SxProps<Theme>;
  title: SxProps<Theme>;
  body: SxProps<Theme>;
  checkboxRow: SxProps<Theme>;
  actions: SxProps<Theme>;
  trailing: SxProps<Theme>;
}

export const tourStyles: ITourStyles = {
  // Invisible, but it sits above the page so nothing behind the scrim can be
  // clicked while the tour runs.
  blocker: (theme) => ({
    position: "fixed",
    inset: 0,
    zIndex: theme.zIndex.tooltip,
  }),
  // One element does both jobs: it is the ring around the target, and its
  // oversized shadow paints the scrim everywhere the ring is not.
  spotlight: (rect) => (theme: Theme) => ({
    position: "fixed",
    top: rect.top,
    left: rect.left,
    width: rect.width,
    height: rect.height,
    borderRadius: "6px",
    border: `2px solid ${theme.palette.primary.main}`,
    boxShadow: `0 0 0 100vmax ${alpha(
      NAVBAR[theme.palette.mode].background,
      SCRIM_OPACITY[theme.palette.mode],
    )}`,
    pointerEvents: "none",
    zIndex: theme.zIndex.tooltip + 1,
    ...fadeIn,
  }),
  card: (box) => (theme: Theme) => ({
    position: "fixed",
    zIndex: theme.zIndex.tooltip + 2,
    ...box,
    p: 2,
    borderRadius: 2,
    border: "1px solid",
    borderColor: "divider",
    outline: "none",
  }),
  header: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 1,
    mb: 0.5,
  },
  title: {
    fontWeight: 700,
  },
  body: {
    mt: 0.5,
  },
  checkboxRow: {
    mt: 1.5,
  },
  actions: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 1,
    mt: 1.5,
    flexWrap: "wrap",
  },
  trailing: {
    display: "flex",
    alignItems: "center",
    gap: 1,
    ml: "auto",
  },
};
