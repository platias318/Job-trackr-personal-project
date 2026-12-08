import TableRowsIcon from "@mui/icons-material/TableRows";
import ViewKanbanIcon from "@mui/icons-material/ViewKanban";
import { ToggleButton, ToggleButtonGroup } from "@mui/material";
import { useTranslation } from "react-i18next";

import type { ApplicationsView } from "@/hooks/useApplicationsView";

import { viewToggleStyles } from "./ViewToggle.styles";

interface IProps {
  view: ApplicationsView;
  onChange: (view: ApplicationsView) => void;
}

export const ViewToggle = ({ view, onChange }: IProps) => {
  const { t } = useTranslation();

  return (
    <ToggleButtonGroup
      exclusive
      size="small"
      value={view}
      onChange={(_, next: ApplicationsView | null) => {
        if (next) onChange(next);
      }}
      aria-label={t("Dashboard.ApplicationsTab.viewToggleAria")}
      sx={viewToggleStyles.group}
    >
      <ToggleButton
        value="table"
        aria-label={t("Dashboard.ApplicationsTab.viewTable")}
        title={t("Dashboard.ApplicationsTab.viewTable")}
      >
        <TableRowsIcon fontSize="small" />
      </ToggleButton>
      <ToggleButton
        value="board"
        aria-label={t("Dashboard.ApplicationsTab.viewBoard")}
        title={t("Dashboard.ApplicationsTab.viewBoard")}
      >
        <ViewKanbanIcon fontSize="small" />
      </ToggleButton>
    </ToggleButtonGroup>
  );
};
