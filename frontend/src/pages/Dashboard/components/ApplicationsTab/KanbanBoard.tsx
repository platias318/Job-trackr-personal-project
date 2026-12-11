import {
  type Announcements,
  DndContext,
  type DragEndEvent,
  DragOverlay,
  type DragStartEvent,
  MouseSensor,
  pointerWithin,
  type ScreenReaderInstructions,
  TouchSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import { Box } from "@mui/material";
import { useMemo, useRef, useState } from "react";

import {
  type Application,
  type ApplicationStatus,
  type StatusLayoutEntry,
} from "@/types/application.types";
import {
  DRAG_ACTIVATION_DISTANCE,
  groupByStatus,
  resolveDrop,
} from "@/utils/kanban";

import { kanbanBoardStyles } from "./KanbanBoard.styles";
import { KanbanCardView } from "./KanbanCard";
import { KanbanColumn } from "./KanbanColumn";
import { KanbanScrollbar } from "./KanbanScrollbar";

// The board is pointer-only, so the screen-reader narration is muted instead
// of announcing drag instructions in English inside a translated UI.
const SILENT_ANNOUNCEMENTS: Announcements = {
  onDragStart: () => "",
  onDragOver: () => "",
  onDragEnd: () => "",
  onDragCancel: () => "",
};

const SILENT_INSTRUCTIONS: ScreenReaderInstructions = { draggable: "" };

interface IProps {
  applications: Application[];
  statusLayout: StatusLayoutEntry[];
  onEdit: (app: Application) => void;
  onMove: (id: number, status: ApplicationStatus) => void;
  onDelete: (app: Application) => void;
}

export const KanbanBoard = ({
  applications,
  statusLayout,
  onEdit,
  onMove,
  onDelete,
}: IProps) => {
  const [activeId, setActiveId] = useState<number | null>(null);
  const boardRef = useRef<HTMLDivElement>(null);

  const statuses = useMemo(
    () =>
      statusLayout
        .filter((entry) => entry.visible)
        .map((entry) => entry.status),
    [statusLayout],
  );

  const sensors = useSensors(
    useSensor(TouchSensor, {
      activationConstraint: { delay: 200, tolerance: 8 },
    }),
    useSensor(MouseSensor, {
      activationConstraint: { distance: DRAG_ACTIVATION_DISTANCE },
    }),
  );

  const groups = useMemo(() => groupByStatus(applications), [applications]);

  const activeApp =
    activeId === null
      ? null
      : (applications.find((app) => app.id === activeId) ?? null);

  const handleDragStart = (event: DragStartEvent) => {
    setActiveId(Number(event.active.id));
  };

  const handleDragEnd = (event: DragEndEvent) => {
    setActiveId(null);

    const drop = resolveDrop(
      event.active.id,
      event.over ? event.over.id : null,
      applications,
    );

    if (drop) onMove(drop.id, drop.status);
  };

  return (
    <DndContext
      sensors={sensors}
      // Follows the pointer rather than the card's rectangle, so a card only
      // needs to be dragged over the target column, not a whole card width
      // past it.
      collisionDetection={pointerWithin}
      accessibility={{
        announcements: SILENT_ANNOUNCEMENTS,
        screenReaderInstructions: SILENT_INSTRUCTIONS,
      }}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
      onDragCancel={() => setActiveId(null)}
    >
      <KanbanScrollbar targetRef={boardRef} />
      <Box ref={boardRef} sx={kanbanBoardStyles.board}>
        {statuses.map((status) => (
          <KanbanColumn
            key={status}
            status={status}
            applications={groups[status]}
            statusLayout={statusLayout}
            onEdit={onEdit}
            onMove={onMove}
            onDelete={onDelete}
          />
        ))}
      </Box>

      <DragOverlay dropAnimation={null}>
        {activeApp && <KanbanCardView app={activeApp} elevated />}
      </DragOverlay>
    </DndContext>
  );
};
