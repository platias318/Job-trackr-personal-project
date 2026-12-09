import type { Theme } from "@mui/material";
import type { SystemStyleObject } from "@mui/system";

interface IKanbanScrollbarStyles {
  root: SystemStyleObject<Theme>;
  thumb: SystemStyleObject<Theme>;
}

// A range input is used as the scrollbar: it gives a real slider role,
// keyboard control and pointer/touch dragging without custom capture code.
export const kanbanScrollbarStyles: IKanbanScrollbarStyles = {
  root: {
    display: "block",
    width: "100%",
    height: 6,
    m: 0,
    mb: 1.5,
    p: 0,
    appearance: "none",
    backgroundColor: "transparent",
    cursor: "pointer",
    "&:focus-visible": {
      outline: "2px solid",
      outlineColor: "primary.main",
      outlineOffset: 4,
    },
    "&::-webkit-slider-runnable-track": {
      height: 6,
      borderRadius: 999,
      backgroundColor: "divider",
    },
    "&:hover::-webkit-slider-thumb": {
      backgroundColor: "text.secondary",
    },
    "&::-moz-range-track": {
      height: 6,
      borderRadius: 999,
      backgroundColor: "divider",
    },
    "&:hover::-moz-range-thumb": {
      backgroundColor: "text.secondary",
    },
  },
  thumb: {
    appearance: "none",
    height: 6,
    border: "none",
    borderRadius: 999,
    backgroundColor: "text.disabled",
    transition: "background-color 120ms",
  },
};
