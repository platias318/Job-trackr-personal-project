import type { SxProps, Theme } from "@mui/material";

interface IAccountMenuStyles {
  trigger: SxProps<Theme>;
  triggerName: SxProps<Theme>;
  chevron: (isOpen: boolean) => SxProps<Theme>;
  paper: SxProps<Theme>;
  identity: SxProps<Theme>;
  email: SxProps<Theme>;
  section: SxProps<Theme>;
  sectionCaption: SxProps<Theme>;
  appearanceRow: SxProps<Theme>;
  languageRow: SxProps<Theme>;
  languageCheck: (isActive: boolean) => SxProps<Theme>;
  logoutButton: SxProps<Theme>;
}

export const accountMenuStyles: IAccountMenuStyles = {
  trigger: {
    color: "text.primary",
    textTransform: "none",
    minWidth: 0,
    maxWidth: "100%",
    gap: 0.5,
    px: 1,
    py: 0.5,
    borderRadius: 1.5,
    fontSize: "0.95rem",
    fontWeight: 600,
    "&:hover": {
      backgroundColor: "action.hover",
    },
  },
  triggerName: {
    maxWidth: { xs: 96, sm: 160 },
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
    fontSize: "inherit",
    fontWeight: "inherit",
  },
  chevron: (isOpen) => ({
    fontSize: 18,
    transition: "transform 0.2s ease",
    transform: isOpen ? "rotate(180deg)" : "none",
  }),
  paper: {
    width: 300,
    maxWidth: "calc(100vw - 24px)",
    mt: 1,
    borderRadius: 2,
  },
  identity: {
    px: 2,
    py: 1.5,
    minWidth: 0,
  },
  email: {
    mt: 0.25,
    maxWidth: "100%",
  },
  section: {
    py: 1,
  },
  sectionCaption: {
    display: "block",
    px: 2,
    mb: 0.5,
    color: "text.secondary",
    textTransform: "uppercase",
    letterSpacing: "0.08em",
    fontWeight: 600,
  },
  appearanceRow: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 2,
    px: 2,
    py: 0.5,
  },
  languageRow: {
    justifyContent: "space-between",
    gap: 2,
    px: 2,
    py: 0.75,
  },
  languageCheck: (isActive) => ({
    fontSize: 18,
    color: "primary.main",
    visibility: isActive ? "visible" : "hidden",
  }),
  logoutButton: {
    justifyContent: "flex-start",
    gap: 1,
    px: 2,
    py: 1,
    borderRadius: 0,
    textTransform: "none",
  },
};
