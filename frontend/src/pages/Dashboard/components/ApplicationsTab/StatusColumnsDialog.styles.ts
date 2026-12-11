import type { SxProps, Theme } from "@mui/material";

interface IStatusColumnsDialogStyles {
  hint: SxProps<Theme>;
  list: SxProps<Theme>;
  row: SxProps<Theme>;
  rowHidden: SxProps<Theme>;
  rowDragging: SxProps<Theme>;
  dragHandle: SxProps<Theme>;
  label: SxProps<Theme>;
  hiddenLabel: SxProps<Theme>;
  moveButtons: SxProps<Theme>;
  error: SxProps<Theme>;
}

export const statusColumnsDialogStyles: IStatusColumnsDialogStyles = {
  hint: {
    mb: 1.5,
    display: "block",
  },
  list: {
    display: "flex",
    flexDirection: "column",
    gap: 0.5,
    maxHeight: { xs: "60vh", sm: 420 },
    overflowY: "auto",
    pr: 0.5,
  },
  row: {
    display: "flex",
    alignItems: "center",
    gap: 0.5,
    px: 0.5,
    borderRadius: 2,
    border: "1px solid",
    borderColor: "divider",
    backgroundColor: "background.paper",
  },
  rowHidden: {
    opacity: 0.55,
  },
  rowDragging: {
    opacity: 1,
    boxShadow: 3,
    position: "relative",
    zIndex: 1,
  },
  dragHandle: {
    cursor: "grab",
    color: "text.secondary",
    "&:active": { cursor: "grabbing" },
  },
  label: {
    flex: 1,
    minWidth: 0,
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  },
  hiddenLabel: {
    color: "text.secondary",
  },
  moveButtons: {
    display: "flex",
    alignItems: "center",
  },
  error: {
    mt: 1,
  },
};
