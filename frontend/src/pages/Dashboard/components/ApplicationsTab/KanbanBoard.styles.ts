import type { SxProps, Theme } from "@mui/material";

interface IKanbanBoardStyles {
  board: SxProps<Theme>;
}

export const kanbanBoardStyles: IKanbanBoardStyles = {
  board: {
    display: "flex",
    alignItems: "flex-start",
    gap: 1.5,
    overflowX: "auto",
    // The KanbanScrollbar above the board replaces the native bottom bar.
    scrollbarWidth: "none",
    "&::-webkit-scrollbar": {
      display: "none",
    },
    scrollSnapType: { xs: "x mandatory", md: "none" },
  },
};
