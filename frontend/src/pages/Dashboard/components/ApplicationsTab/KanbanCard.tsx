import type { DraggableSyntheticListeners } from "@dnd-kit/core";
import { useDraggable } from "@dnd-kit/core";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import MoreVertIcon from "@mui/icons-material/MoreVert";
import {
  Box,
  Card,
  CardActionArea,
  IconButton,
  Menu,
  MenuItem,
  Tooltip,
  Typography,
} from "@mui/material";
import { type MouseEvent, type PointerEvent, useRef, useState } from "react";
import { useTranslation } from "react-i18next";

import {
  type Application,
  type ApplicationStatus,
  STATUS_META,
  STATUS_TRANSLATION_KEYS,
  type StatusLayoutEntry,
} from "@/types/application.types";
import { DRAG_ACTIVATION_DISTANCE } from "@/utils/kanban";
import { statusLayoutView } from "@/utils/statusLayout";

import { FollowUpBadge } from "./FollowUpBadge";
import { kanbanCardStyles } from "./KanbanCard.styles";

interface ICardViewProps {
  app: Application;
  statusLayout?: StatusLayoutEntry[];
  onEdit?: (app: Application) => void;
  onMove?: (id: number, status: ApplicationStatus) => void;
  onDelete?: (app: Application) => void;
  rootRef?: (element: HTMLElement | null) => void;
  listeners?: DraggableSyntheticListeners;
  isDragging?: boolean;
  elevated?: boolean;
}

// Presentational card. Also used inside DragOverlay, where no drag wiring or
// move menu is wanted, so the drag setup lives in KanbanCard below.
export const KanbanCardView = ({
  app,
  statusLayout,
  onEdit,
  onMove,
  onDelete,
  rootRef,
  listeners,
  isDragging,
  elevated,
}: ICardViewProps) => {
  const { t } = useTranslation();
  const pointerStart = useRef<{ x: number; y: number } | null>(null);
  const [menuAnchor, setMenuAnchor] = useState<HTMLElement | null>(null);
  const menuId = `move-to-menu-${app.id}`;

  // The quick-move menu follows the user's column order and marks statuses
  // they have hidden, but still lets them move a card into one.
  const { statusOrder, hiddenStatuses } = statusLayoutView(statusLayout);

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

  const closeMenu = () => setMenuAnchor(null);

  const handleMove = (status: ApplicationStatus) => {
    closeMenu();
    onMove?.(app.id, status);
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

      {(onMove || onDelete) && (
        <Box sx={kanbanCardStyles.actions}>
          {onMove && (
            <>
              <IconButton
                size="small"
                aria-label={t("Dashboard.ApplicationsTab.kanbanMoveTo")}
                aria-haspopup="menu"
                aria-expanded={menuAnchor ? true : undefined}
                aria-controls={menuAnchor ? menuId : undefined}
                // Keep a press on the button from starting a card drag on touch
                // or with the mouse.
                onMouseDown={(event) => event.stopPropagation()}
                onTouchStart={(event) => event.stopPropagation()}
                onClick={(event) => setMenuAnchor(event.currentTarget)}
                sx={kanbanCardStyles.menuButton}
              >
                <MoreVertIcon fontSize="small" />
              </IconButton>
              <Menu
                id={menuId}
                anchorEl={menuAnchor}
                open={Boolean(menuAnchor)}
                onClose={closeMenu}
                anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
                transformOrigin={{ vertical: "top", horizontal: "right" }}
              >
                {statusOrder
                  .filter((status) => status !== app.status)
                  .map((status) => (
                    <MenuItem key={status} onClick={() => handleMove(status)}>
                      {STATUS_META[status].emoji}{" "}
                      {t(
                        `Dashboard.ApplicationsTab.${STATUS_TRANSLATION_KEYS[status]}`,
                      )}
                      {hiddenStatuses.has(status) &&
                        ` ${t("Dashboard.ApplicationsTab.columnsHiddenSuffix")}`}
                    </MenuItem>
                  ))}
              </Menu>
            </>
          )}
          {onDelete && (
            <Tooltip
              title={t("Dashboard.ApplicationsTab.deleteApplication")}
              arrow
            >
              <IconButton
                size="small"
                aria-label={t("Dashboard.ApplicationsTab.delete")}
                // Same guard as the move button: deleting must not start a drag.
                onMouseDown={(event) => event.stopPropagation()}
                onTouchStart={(event) => event.stopPropagation()}
                onClick={() => onDelete(app)}
                sx={kanbanCardStyles.deleteButton}
              >
                <DeleteOutlineIcon fontSize="small" />
              </IconButton>
            </Tooltip>
          )}
        </Box>
      )}
    </Card>
  );
};

interface IProps {
  app: Application;
  statusLayout: StatusLayoutEntry[];
  onEdit: (app: Application) => void;
  onMove: (id: number, status: ApplicationStatus) => void;
  onDelete: (app: Application) => void;
}

export const KanbanCard = ({
  app,
  statusLayout,
  onEdit,
  onMove,
  onDelete,
}: IProps) => {
  const { setNodeRef, listeners, isDragging } = useDraggable({ id: app.id });

  return (
    <KanbanCardView
      app={app}
      statusLayout={statusLayout}
      onEdit={onEdit}
      onMove={onMove}
      onDelete={onDelete}
      rootRef={setNodeRef}
      listeners={listeners}
      isDragging={isDragging}
    />
  );
};
