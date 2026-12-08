import type { Theme } from "@mui/material";
import type { SystemStyleObject } from "@mui/system";

interface IKanbanScrollbarStyles {
  track: SystemStyleObject<Theme>;
  thumb: SystemStyleObject<Theme>;
}

export const kanbanScrollbarStyles: IKanbanScrollbarStyles = {
  track: {
    position: "relative",
    height: 10,
    mb: 1,
    borderRadius: 999,
    backgroundColor: "action.hover",
    overflow: "hidden",
    cursor: "pointer",
  },
  thumb: {
    position: "absolute",
    top: 2,
    height: 6,
    borderRadius: 999,
    backgroundColor: "text.disabled",
    opacity: 0.45,
    transition: "opacity 120ms",
    cursor: "grab",
    "&:hover": {
      opacity: 0.8,
    },
    "&:active": {
      opacity: 0.9,
      cursor: "grabbing",
    },
  },
};
