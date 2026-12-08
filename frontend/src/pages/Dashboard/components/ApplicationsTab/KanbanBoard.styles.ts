import type { SxProps, Theme } from "@mui/material";

interface IKanbanBoardStyles {
  root: SxProps<Theme>;
  board: SxProps<Theme>;
}

export const kanbanBoardStyles: IKanbanBoardStyles = {
  root: {
    position: "relative",
  },
  board: {
    display: "flex",
    alignItems: "flex-start",
    gap: 1.5,
    overflowX: "auto",
    pb: 1.5,
    scrollSnapType: { xs: "x mandatory", md: "none" },
    // The custom KanbanScrollbar above replaces the native one.
    scrollbarWidth: "none",
    "&::-webkit-scrollbar": {
      display: "none",
    },
  },
};
