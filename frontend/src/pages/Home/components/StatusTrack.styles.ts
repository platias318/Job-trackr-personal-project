import type { SxProps, Theme } from "@mui/material";
import { alpha } from "@mui/material";

interface IStatusTrackStyles {
  root: SxProps<Theme>;
  item: SxProps<Theme>;
  dot: (color: string) => SxProps<Theme>;
  label: SxProps<Theme>;
  connector: (from: string, to: string) => SxProps<Theme>;
}

export const statusTrackStyles: IStatusTrackStyles = {
  root: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: { xs: 0.5, sm: 1 },
    width: "100%",
    maxWidth: 360,
    mx: "auto",
    mb: 4,
  },
  item: {
    display: "inline-flex",
    alignItems: "center",
    gap: { xs: 0.5, sm: 0.75 },
    minWidth: 0,
  },
  dot: (color) => ({
    width: { xs: 6, sm: 7 },
    height: { xs: 6, sm: 7 },
    flexShrink: 0,
    borderRadius: "50%",
    backgroundColor: color,
    boxShadow: `0 0 0 3px ${alpha(color, 0.22)}`,
  }),
  label: {
    fontSize: { xs: "0.625rem", sm: "0.8125rem" },
    fontWeight: 600,
    lineHeight: 1,
    letterSpacing: "0.01em",
    color: "text.secondary",
    whiteSpace: "nowrap",
  },
  connector: (from, to) => ({
    flex: { xs: "0 1 16px", sm: "0 1 28px" },
    minWidth: { xs: 4, sm: 8 },
    height: 1,
    borderRadius: 1,
    backgroundImage: `linear-gradient(90deg, ${alpha(from, 0.65)} 0%, ${alpha(
      to,
      0.65,
    )} 100%)`,
  }),
};
