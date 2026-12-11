import type { SxProps, Theme } from "@mui/material";

interface IMainPageTextStyles {
  heading: SxProps<Theme>;
  subtitle: SxProps<Theme>;
}

export const mainPageTextStyles: IMainPageTextStyles = {
  heading: {
    fontWeight: 800,
    textAlign: "center",
    fontSize: { xs: "1.8rem", sm: "2.2rem" },
    lineHeight: 1.16,
    letterSpacing: "-0.02em",
    mb: 2,
    backgroundImage: (theme: Theme) =>
      theme.palette.mode === "dark"
        ? `linear-gradient(102deg, ${theme.palette.text.primary} 0%, ${theme.palette.primary.light} 55%, ${theme.palette.secondary.light} 100%)`
        : `linear-gradient(102deg, ${theme.palette.text.primary} 0%, ${theme.palette.primary.main} 58%, #c15a1e 100%)`,
    WebkitBackgroundClip: "text",
    backgroundClip: "text",
    WebkitTextFillColor: "transparent",
    color: "text.primary",
    // Clipped text disappears in forced-colours mode, so paint it normally there.
    "@media (forced-colors: active)": {
      WebkitTextFillColor: "CanvasText",
      color: "CanvasText",
    },
  },
  subtitle: {
    textAlign: "center",
    maxWidth: 430,
    mx: "auto",
    mb: 2.5,
    fontSize: { xs: "0.95rem", sm: "1.0625rem" },
    lineHeight: 1.6,
  },
};
