import type { Theme } from "@mui/material";
import type { SystemStyleObject } from "@mui/system";

// The card width is derived from the column so the drag overlay matches the
// card it replaces (column padding is theme spacing 1 = 8px per side).
export const KANBAN_COLUMN_WIDTH = 260;
export const KANBAN_CARD_WIDTH = KANBAN_COLUMN_WIDTH - 16;

interface IKanbanColumnStyles {
  column: SystemStyleObject<Theme>;
  header: SystemStyleObject<Theme>;
  title: SystemStyleObject<Theme>;
  count: SystemStyleObject<Theme>;
  dropArea: SystemStyleObject<Theme>;
  dropAreaOver: SystemStyleObject<Theme>;
  empty: SystemStyleObject<Theme>;
}

export const kanbanColumnStyles: IKanbanColumnStyles = {
  column: {
    flex: `0 0 ${KANBAN_COLUMN_WIDTH}px`,
    minWidth: KANBAN_COLUMN_WIDTH,
    display: "flex",
    flexDirection: "column",
    gap: 1,
    p: 1,
    borderRadius: 2,
    border: "1px solid",
    borderTop: "3px solid",
    borderColor: "divider",
    scrollSnapAlign: "start",
  },
  header: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 1,
    px: 0.5,
    pt: 0.5,
  },
  title: {
    minWidth: 0,
    fontWeight: 600,
  },
  count: {
    flexShrink: 0,
    fontWeight: 600,
    fontSize: "0.72rem",
  },
  dropArea: {
    display: "flex",
    flexDirection: "column",
    gap: 1,
    flexGrow: 1,
    minHeight: 140,
    p: 0.5,
    borderRadius: 2,
    border: "1px dashed transparent",
    transition: "background-color 120ms, border-color 120ms",
  },
  dropAreaOver: {
    backgroundColor: "action.selected",
    borderColor: "primary.main",
  },
  empty: {
    textAlign: "center",
    py: 2,
  },
};
