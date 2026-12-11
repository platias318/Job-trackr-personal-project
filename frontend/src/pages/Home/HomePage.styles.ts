import { alpha, type SxProps, type Theme } from "@mui/material";

interface IHomePageStyles {
  root: SxProps<Theme>;
  container: SxProps<Theme>;
  content: SxProps<Theme>;
  hero: SxProps<Theme>;
  card: SxProps<Theme>;
}

const fadeUp = (delayMs: number) => ({
  animation: `homeFadeUp 700ms ${delayMs}ms cubic-bezier(0.2, 0.7, 0.2, 1) both`,
  "@keyframes homeFadeUp": {
    from: { opacity: 0, transform: "translateY(18px)" },
    to: { opacity: 1, transform: "translateY(0)" },
  },
  "@media (prefers-reduced-motion: reduce)": { animation: "none" },
});

export const homePageStyles: IHomePageStyles = {
  root: {
    minHeight: "100dvh",
    display: "flex",
    flexDirection: "column",
    position: "relative",
    isolation: "isolate",
    backgroundColor: "background.default",
    "&::before": {
      content: '""',
      position: "fixed",
      inset: 0,
      zIndex: -2,
      pointerEvents: "none",
      backgroundImage: (theme: Theme) =>
        theme.palette.mode === "dark"
          ? `radial-gradient(62% 62% at 12% 6%, ${alpha(theme.palette.primary.main, 0.46)} 0%, transparent 62%),
             radial-gradient(55% 55% at 88% 94%, ${alpha(theme.palette.secondary.main, 0.3)} 0%, transparent 60%),
             radial-gradient(70% 65% at 55% 52%, ${alpha(theme.palette.primary.light, 0.12)} 0%, transparent 72%)`
          : `radial-gradient(60% 60% at 12% 6%, ${alpha(theme.palette.primary.main, 0.24)} 0%, transparent 62%),
             radial-gradient(55% 55% at 88% 94%, ${alpha(theme.palette.secondary.main, 0.28)} 0%, transparent 60%),
             radial-gradient(75% 70% at 55% 52%, ${alpha(theme.palette.primary.light, 0.16)} 0%, transparent 74%)`,
    },
    "&::after": {
      content: '""',
      position: "fixed",
      inset: 0,
      zIndex: -1,
      pointerEvents: "none",
      backgroundImage: (theme: Theme) =>
        `radial-gradient(${alpha(
          theme.palette.text.primary,
          theme.palette.mode === "dark" ? 0.16 : 0.1,
        )} 1px, transparent 1px)`,
      backgroundSize: "22px 22px",
      maskImage:
        "radial-gradient(ellipse 70% 60% at 50% 42%, #000 0%, transparent 78%)",
      WebkitMaskImage:
        "radial-gradient(ellipse 70% 60% at 50% 42%, #000 0%, transparent 78%)",
    },
  },
  container: {
    flex: 1,
    display: "flex",
  },
  content: {
    flex: 1,
    width: "100%",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    py: { xs: 4, sm: 6 },
  },
  hero: fadeUp(0),
  card: {
    width: "100%",
    p: { xs: 3, sm: 4 },
    borderRadius: "24px",
    border: "1px solid transparent",
    backgroundImage: (theme: Theme) => {
      const paper = alpha(
        theme.palette.background.paper,
        theme.palette.mode === "dark" ? 0.62 : 0.88,
      );

      return `linear-gradient(${paper}, ${paper}), linear-gradient(135deg, ${alpha(
        theme.palette.primary.main,
        0.55,
      )} 0%, ${alpha(theme.palette.secondary.main, 0.45)} 100%)`;
    },
    backgroundClip: "padding-box, border-box",
    backdropFilter: "blur(20px)",
    WebkitBackdropFilter: "blur(20px)",
    boxShadow: (theme: Theme) =>
      theme.palette.mode === "dark"
        ? `0 30px 70px -32px ${alpha("#000000", 0.85)}`
        : `0 24px 56px -30px ${alpha(theme.palette.text.primary, 0.4)}, 0 1px 2px ${alpha(
            theme.palette.text.primary,
            0.06,
          )}`,
    ...fadeUp(150),
  },
};
