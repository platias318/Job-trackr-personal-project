import type { DraggableSyntheticListeners } from "@dnd-kit/core";
import { useDraggable } from "@dnd-kit/core";
import DragIndicatorIcon from "@mui/icons-material/DragIndicator";
import { Box, Card, CardActionArea, Typography } from "@mui/material";
import { type MouseEvent, type PointerEvent, useRef } from "react";
import { useTranslation } from "react-i18next";

import type { Application } from "@/types/application.types";
import { DRAG_ACTIVATION_DISTANCE } from "@/utils/kanban";

import { FollowUpBadge } from "./FollowUpBadge";
import { kanbanCardStyles } from "./KanbanCard.styles";

interface ICardViewProps {
  app: Application;
  onEdit?: (app: Application) => void;
  rootRef?: (element: HTMLElement | null) => void;
  listeners?: DraggableSyntheticListeners;
  isDragging?: boolean;
  elevated?: boolean;
}

// Presentational card. Also used inside DragOverlay, where no drag wiring is
// wanted, so the drag setup lives in KanbanCard below.
export const KanbanCardView = ({
  app,
  onEdit,
  rootRef,
  listeners,
  isDragging,
  elevated,
}: ICardViewProps) => {
  const { t } = useTranslation();
  const pointerStart = useRef<{ x: number; y: number } | null>(null);

  const handlePointerDownCapture = (event: PointerEvent<HTMLDivElement>) => {
    pointerStart.current = { x: event.clientX, y: event.clientY };
  };

  // The whole card is the drag surface, so a drop also produces a click. Only
  // treat it as a click-to-edit when the pointer barely moved.
  const handleClick = (event: MouseEvent<HTMLElement>) => {
    const start = pointerStart.current;
    pointerStart.current = null;

    if (
      start &&
      Math.hypot(event.clientX - start.x, event.clientY - start.y) >
        DRAG_ACTIVATION_DISTANCE
    ) {
      return;
    }

    onEdit?.(app);
  };

  return (
    <Card
      ref={rootRef}
      {...listeners}
      onPointerDownCapture={handlePointerDownCapture}
      variant="outlined"
      sx={{
        ...kanbanCardStyles.card,
        ...(elevated ? kanbanCardStyles.elevated : {}),
        ...(isDragging ? kanbanCardStyles.dragging : {}),
      }}
    >
      <CardActionArea
        disabled={!onEdit}
        onClick={handleClick}
        sx={kanbanCardStyles.action}
      >
        <Typography variant="subtitle2" sx={kanbanCardStyles.company}>
          {app.company_name}
        </Typography>
        <Typography
          variant="caption"
          color="text.secondary"
          sx={kanbanCardStyles.title}
        >
          {app.job_title}
        </Typography>
        <Box sx={kanbanCardStyles.meta}>
          <Typography variant="caption" color="text.secondary">
            {t("Dashboard.ApplicationsTab.createdOn")}{" "}
            {new Date(app.created_at).toLocaleDateString()}
          </Typography>
          {app.follow_up_date && <FollowUpBadge app={app} />}
        </Box>
      </CardActionArea>

      <DragIndicatorIcon aria-hidden sx={kanbanCardStyles.grip} />
    </Card>
  );
};

interface IProps {
  app: Application;
  onEdit: (app: Application) => void;
}

export const KanbanCard = ({ app, onEdit }: IProps) => {
  const { setNodeRef, listeners, isDragging } = useDraggable({ id: app.id });

  return (
    <KanbanCardView
      app={app}
      onEdit={onEdit}
      rootRef={setNodeRef}
      listeners={listeners}
      isDragging={isDragging}
    />
  );
};
