import type { SxProps, Theme } from "@mui/material";

interface IPasteJobBarStyles {
  root: SxProps<Theme>;
  button: SxProps<Theme>;
}

export const pasteJobBarStyles: IPasteJobBarStyles = {
  root: {
    display: "flex",
    flexDirection: { xs: "column", sm: "row" },
    alignItems: { xs: "stretch", sm: "flex-start" },
    gap: 1,
    mb: 2,
  },
  button: {
    flexShrink: 0,
    minHeight: 40,
  },
};
