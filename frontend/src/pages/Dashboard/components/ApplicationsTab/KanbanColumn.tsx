import { useDroppable } from "@dnd-kit/core";
import { Box, Chip, Typography } from "@mui/material";
import { useTranslation } from "react-i18next";

import {
  type Application,
  type ApplicationStatus,
  STATUS_META,
  STATUS_TRANSLATION_KEYS,
  type StatusLayoutEntry,
} from "@/types/application.types";

import { KanbanCard } from "./KanbanCard";
import { kanbanColumnStyles } from "./KanbanColumn.styles";

interface IProps {
  status: ApplicationStatus;
  applications: Application[];
  statusLayout: StatusLayoutEntry[];
  onEdit: (app: Application) => void;
  onMove: (id: number, status: ApplicationStatus) => void;
  onDelete: (app: Application) => void;
}

export const KanbanColumn = ({
  status,
  applications,
  statusLayout,
  onEdit,
  onMove,
  onDelete,
}: IProps) => {
  const { t } = useTranslation();
  const { setNodeRef, isOver } = useDroppable({ id: status });
  const meta = STATUS_META[status];

  return (
    <Box
      ref={setNodeRef}
      sx={{
        ...kanbanColumnStyles.column,
        borderColor: `${meta.color}55`,
        borderTopColor: meta.color,
      }}
    >
      <Box sx={kanbanColumnStyles.header}>
        <Typography variant="subtitle2" noWrap sx={kanbanColumnStyles.title}>
          {meta.emoji}{" "}
          {t(`Dashboard.ApplicationsTab.${STATUS_TRANSLATION_KEYS[status]}`)}
        </Typography>
        <Chip
          size="small"
          label={applications.length}
          sx={{
            ...kanbanColumnStyles.count,
            backgroundColor: `${meta.color}22`,
            color: meta.color,
          }}
        />
      </Box>

      <Box
        sx={{
          ...kanbanColumnStyles.dropArea,
          ...(isOver ? kanbanColumnStyles.dropAreaOver : {}),
        }}
      >
        {applications.length === 0 ? (
          <Typography
            variant="caption"
            color="text.disabled"
            sx={kanbanColumnStyles.empty}
          >
            {t("Dashboard.ApplicationsTab.kanbanEmptyColumn")}
          </Typography>
        ) : (
          applications.map((app) => (
            <KanbanCard
              key={app.id}
              app={app}
              statusLayout={statusLayout}
              onEdit={onEdit}
              onMove={onMove}
              onDelete={onDelete}
            />
          ))
        )}
      </Box>
    </Box>
  );
};
