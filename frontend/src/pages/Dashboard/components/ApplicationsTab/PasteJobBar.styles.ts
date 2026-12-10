import type { SxProps, Theme } from "@mui/material";

interface IPasteJobBarStyles {
  root: SxProps<Theme>;
  input: SxProps<Theme>;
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
  // MUI turns a multiline input into an auto-grown textarea with `resize: none`.
  // A plain textarea plus this handle lets the user pull the bottom-right corner
  // as far as they like instead of scrolling inside a fixed-height box.
  input: {
    "& textarea": {
      resize: "vertical",
      minHeight: 88,
    },
  },
  button: {
    flexShrink: 0,
    minHeight: 40,
  },
};
