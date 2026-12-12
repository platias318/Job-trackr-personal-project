import { alpha, type SxProps, type Theme } from "@mui/material";

import { NAVBAR } from "@/theme/theme";

interface INavbarStyles {
  root: SxProps<Theme>;
  brand: SxProps<Theme>;
  mark: SxProps<Theme>;
  brandText: SxProps<Theme>;
  rightSlot: SxProps<Theme>;
}

export const navbarStyles: INavbarStyles = {
  root: (theme: Theme) => {
    const nav = NAVBAR[theme.palette.mode];

    return {
      position: "relative",
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      bgcolor: nav.background,
      color: nav.foreground,
      px: { xs: 2, sm: 3, md: 4 },
      py: { xs: 1.5, sm: 1.75 },
      "&::after": {
        content: '""',
        position: "absolute",
        insetInline: 0,
        bottom: 0,
        height: 2,
        background: `linear-gradient(90deg, ${nav.lineFrom} 0%, ${nav.lineTo} 100%)`,
        opacity: 0.85,
        pointerEvents: "none",
      },
    };
  },
  brand: (theme: Theme) => {
    const nav = NAVBAR[theme.palette.mode];

    return {
      display: "flex",
      alignItems: "center",
      gap: 1.25,
      minWidth: 0,
      cursor: "pointer",
      px: 0.5,
      py: 0.25,
      borderRadius: 2,
      color: nav.foreground,
      textDecoration: "none",
      transition: "color 200ms ease",
      "&:focus-visible": {
        outline: `2px solid ${alpha(nav.foreground, 0.7)}`,
        outlineOffset: 2,
      },
      "& .brand-mark": {
        transition:
          "transform 320ms cubic-bezier(0.2, 0.7, 0.2, 1), box-shadow 320ms ease",
      },
      "&:hover": {
        color: nav.hover,
      },
      "&:hover .brand-mark": {
        transform: "rotate(-6deg) scale(1.06)",
        boxShadow: `0 0 0 4px ${alpha(nav.accent, 0.2)}`,
      },
      "@media (prefers-reduced-motion: reduce)": {
        "& .brand-mark": { transition: "none" },
        "&:hover .brand-mark": { transform: "none" },
      },
    };
  },
  mark: (theme: Theme) => {
    const nav = NAVBAR[theme.palette.mode];

    return {
      display: "grid",
      placeItems: "center",
      width: 30,
      height: 30,
      flexShrink: 0,
      borderRadius: "9px",
      backgroundColor: nav.accent,
      color: nav.background,
      fontSize: 18,
    };
  },
  brandText: {
    color: "inherit",
    fontSize: { xs: "1rem", sm: "1.15rem" },
    fontWeight: 700,
    letterSpacing: "-0.02em",
    lineHeight: 1.1,
    whiteSpace: "nowrap",
    overflow: "hidden",
    textOverflow: "ellipsis",
  },
  rightSlot: {
    display: "flex",
    alignItems: "center",
    justifyContent: "flex-end",
    gap: 1,
    minWidth: 0,
    ml: 1,
  },
};
