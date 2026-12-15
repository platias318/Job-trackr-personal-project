import type { Theme } from "@emotion/react";
import type { SxProps } from "@mui/material";
import type { CSSProperties } from "react";

interface ICVPreviewDialogStyles {
  title: SxProps<Theme>;
  titleText: SxProps<Theme>;
  content: SxProps<Theme>;
  frameBox: SxProps<Theme>;
  frame: CSSProperties;
  actions: SxProps<Theme>;
}

export const cvPreviewDialogStyles: ICVPreviewDialogStyles = {
  title: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 2,
  },
  titleText: {
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  },
  content: {
    p: 0,
  },
  frameBox: {
    height: { xs: "65vh", md: "75vh" },
  },
  frame: {
    width: "100%",
    height: "100%",
    border: 0,
    display: "block",
    background: "transparent",
  },
  actions: {
    flexWrap: "wrap",
    gap: 1,
    px: 3,
    pb: 2,
  },
};
