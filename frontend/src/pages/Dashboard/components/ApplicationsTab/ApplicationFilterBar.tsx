import { Box, Chip } from "@mui/material";
import { useTranslation } from "react-i18next";

import {
  type Application,
  type ApplicationStatus,
  STATUS_META,
  STATUS_TRANSLATION_KEYS,
} from "@/types/application.types";

import { applicationFilterBarStyles } from "./ApplicationFilterBar.styles";

interface IProps {
  activeFilter: ApplicationStatus | "All";
  applications: Application[];
  statuses: ApplicationStatus[];
  onChange: (filter: ApplicationStatus | "All") => void;
}

export const ApplicationFilterBar = ({
  activeFilter,
  applications,
  statuses,
  onChange,
}: IProps) => {
  const { t } = useTranslation();
  const filters: (ApplicationStatus | "All")[] = ["All", ...statuses];

  return (
    <Box sx={applicationFilterBarStyles.container} data-tour="tour-filters">
      {filters.map((f) => {
        const count =
          f === "All"
            ? applications.length
            : applications.filter((a) => a.status === f).length;
        const meta = f !== "All" ? STATUS_META[f] : null;
        const isActive = activeFilter === f;
        const label =
          f === "All"
            ? t("Dashboard.ApplicationsTab.all")
            : `${meta?.emoji} ${t(`Dashboard.ApplicationsTab.${STATUS_TRANSLATION_KEYS[f]}`)}`;

        return (
          <Chip
            key={f}
            label={`${label} (${count})`}
            onClick={() => onChange(f)}
            variant={isActive ? "filled" : "outlined"}
            sx={{
              ...(isActive
                ? applicationFilterBarStyles.activeChip
                : applicationFilterBarStyles.chip),
              borderColor: meta?.color ?? "divider",
              ...(isActive && {
                backgroundColor: meta?.color ?? "primary.main",
              }),
            }}
          />
        );
      })}
    </Box>
  );
};
