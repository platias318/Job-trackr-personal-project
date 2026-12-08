import ClearIcon from "@mui/icons-material/Clear";
import SearchIcon from "@mui/icons-material/Search";
import {
  Box,
  IconButton,
  InputAdornment,
  MenuItem,
  TextField,
} from "@mui/material";
import { useTranslation } from "react-i18next";

import type { ApplicationsView } from "@/hooks/useApplicationsView";
import { SORT_OPTIONS, type SortOption } from "@/utils/applicationList";

import { applicationToolbarStyles } from "./ApplicationToolbar.styles";
import { ViewToggle } from "./ViewToggle";

// Status is the column on the board, so these sorts would have no visible
// effect there.
const BOARD_HIDDEN_SORTS: SortOption[] = ["stageFar", "stageEarly"];

interface IProps {
  query: string;
  sort: SortOption;
  view: ApplicationsView;
  onQueryChange: (value: string) => void;
  onSortChange: (value: SortOption) => void;
  onViewChange: (view: ApplicationsView) => void;
}

export const ApplicationToolbar = ({
  query,
  sort,
  view,
  onQueryChange,
  onSortChange,
  onViewChange,
}: IProps) => {
  const { t } = useTranslation();

  const sortOptions =
    view === "board"
      ? SORT_OPTIONS.filter((option) => !BOARD_HIDDEN_SORTS.includes(option))
      : SORT_OPTIONS;

  return (
    <Box sx={applicationToolbarStyles.root}>
      <TextField
        size="small"
        value={query}
        onChange={(e) => onQueryChange(e.target.value)}
        placeholder={t("Dashboard.ApplicationsTab.searchPlaceholder")}
        sx={applicationToolbarStyles.search}
        slotProps={{
          input: {
            startAdornment: (
              <InputAdornment position="start">
                <SearchIcon fontSize="small" />
              </InputAdornment>
            ),
            endAdornment: query ? (
              <InputAdornment position="end">
                <IconButton
                  size="small"
                  aria-label={t("Dashboard.ApplicationsTab.clearSearch")}
                  onClick={() => onQueryChange("")}
                >
                  <ClearIcon fontSize="small" />
                </IconButton>
              </InputAdornment>
            ) : undefined,
          },
        }}
      />
      <TextField
        select
        size="small"
        value={sort}
        onChange={(e) => onSortChange(e.target.value as SortOption)}
        label={t("Dashboard.ApplicationsTab.sortBy")}
        sx={applicationToolbarStyles.sort}
      >
        {sortOptions.map((option) => (
          <MenuItem key={option} value={option}>
            {t(`Dashboard.ApplicationsTab.sort.${option}`)}
          </MenuItem>
        ))}
      </TextField>
      <Box sx={applicationToolbarStyles.viewToggle}>
        <ViewToggle view={view} onChange={onViewChange} />
      </Box>
    </Box>
  );
};
