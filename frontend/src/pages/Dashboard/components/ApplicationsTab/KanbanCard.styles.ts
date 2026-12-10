import type { Theme } from "@mui/material";
import type { SystemStyleObject } from "@mui/system";

import { KANBAN_CARD_WIDTH } from "./KanbanColumn.styles";

interface IKanbanCardStyles {
  card: SystemStyleObject<Theme>;
  elevated: SystemStyleObject<Theme>;
  dragging: SystemStyleObject<Theme>;
  action: SystemStyleObject<Theme>;
  company: SystemStyleObject<Theme>;
  title: SystemStyleObject<Theme>;
  meta: SystemStyleObject<Theme>;
  actions: SystemStyleObject<Theme>;
  menuButton: SystemStyleObject<Theme>;
  deleteButton: SystemStyleObject<Theme>;
}

export const kanbanCardStyles: IKanbanCardStyles = {
  card: {
    position: "relative",
    borderRadius: 2,
    backgroundColor: "background.paper",
    borderColor: "divider",
    boxShadow: 1,
    cursor: "grab",
    userSelect: "none",
  },
  elevated: {
    boxShadow: 8,
    width: KANBAN_CARD_WIDTH,
    cursor: "grabbing",
  },
  dragging: {
    opacity: 0.4,
  },
  action: {
    p: 1.25,
    // Room for the move and delete buttons in the top-right corner.
    pr: 8,
    display: "flex",
    flexDirection: "column",
    alignItems: "stretch",
    justifyContent: "flex-start",
    gap: 0.5,
    textAlign: "left",
    cursor: "inherit",
  },
  company: {
    fontWeight: 600,
    overflowWrap: "anywhere",
  },
  title: {
    overflow: "hidden",
    display: "-webkit-box",
    WebkitLineClamp: 2,
    WebkitBoxOrient: "vertical",
    overflowWrap: "anywhere",
  },
  meta: {
    display: "flex",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 0.75,
    minWidth: 0,
    mt: 0.25,
  },
  actions: {
    position: "absolute",
    top: 2,
    right: 2,
    zIndex: 1,
    display: "flex",
    alignItems: "center",
  },
  menuButton: {
    color: "text.disabled",
  },
  deleteButton: {
    color: "error.main",
    "&:hover": {
      color: "error.dark",
    },
  },
};
