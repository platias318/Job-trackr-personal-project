import type { SxProps, Theme } from "@mui/material";

interface INavbarStyles {
  root: SxProps<Theme>;
  icon: SxProps<Theme>;
  brand: SxProps<Theme>;
  brandText: SxProps<Theme>;
  rightSlot: SxProps<Theme>;
}

export const navbarStyles: INavbarStyles = {
  root: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    borderBottom: "1px solid",
    borderColor: "divider",
    bgcolor: "primary.main",
    px: { xs: 2, sm: 3, md: 4 },
    py: 2,
  },
  brand: {
    display: "flex",
    alignItems: "center",
    gap: 1,
    cursor: "pointer",
    "& .brand-icon": {
      transition: "transform 0.40s ease, color 0.40s ease",
    },
    "& .brand-text": {
      transition: "color 0.40s ease",
    },
    "&:hover .brand-icon": {
      transform: "rotate(-8deg) scale(1.15)",
      color: "text.primary",
    },
    "&:hover .brand-text": {
      color: "text.primary",
    },
  },
  icon: {
    color: "text.primary",
    display: "flex",
    alignItems: "center",
    fontSize: 22,
  },
  brandText: {
    color: "text.primary",
    fontSize: { xs: "1rem", sm: "1.25rem" },
    whiteSpace: "nowrap",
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
