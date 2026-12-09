import { Box, Typography } from "@mui/material";
import { useTranslation } from "react-i18next";

import {
  STATUS_META,
  STATUS_TRANSLATION_KEYS,
} from "@/types/application.types";
import { DEFAULT_STALE_DAYS, type IStaleApplication } from "@/utils/history";

import { stalePanelStyles } from "./StalePanel.styles";
import { statsTabStyles } from "./StatsTab.styles";

interface IProps {
  rows: IStaleApplication[];
}

const SHOWN = 5;

// The one panel that asks for an action: open applications that have not
// moved for a while and have no follow-up planned.
export const StalePanel = ({ rows }: IProps) => {
  const { t } = useTranslation();
  const shown = rows.slice(0, SHOWN);
  const hidden = rows.length - shown.length;

  return (
    <Box sx={statsTabStyles.panel}>
      <Box sx={statsTabStyles.panelHeader}>
        <Typography variant="subtitle1" fontWeight={700}>
          {t("Dashboard.stats.needsAttention")}
        </Typography>
        {rows.length > 0 && (
          <Typography variant="subtitle1" fontWeight={800}>
            {rows.length}
          </Typography>
        )}
      </Box>
      <Typography variant="caption" color="text.secondary">
        {t("Dashboard.stats.needsAttentionHint", {
          days: DEFAULT_STALE_DAYS,
        })}
      </Typography>

      {rows.length === 0 ? (
        <Typography variant="body2" color="text.secondary" mt={2}>
          {t("Dashboard.stats.staleEmpty")}
        </Typography>
      ) : (
        <Box mt={2}>
          {shown.map(({ application, days }) => {
            const label = t(
              `Dashboard.ApplicationsTab.${STATUS_TRANSLATION_KEYS[application.status]}`,
            );
            return (
              <Box
                key={application.id}
                sx={stalePanelStyles.row}
                data-testid="stale-row"
              >
                <Box sx={stalePanelStyles.names}>
                  <Typography variant="body2" fontWeight={600} noWrap>
                    {application.company_name}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {STATUS_META[application.status].emoji} {label}
                  </Typography>
                </Box>
                <Typography variant="body2" sx={stalePanelStyles.count}>
                  {t("Dashboard.stats.staleDays", { count: days })}
                </Typography>
              </Box>
            );
          })}
          {hidden > 0 && (
            <Typography variant="caption" color="text.secondary" display="block" mt={1}>
              {t("Dashboard.stats.staleMore", { count: hidden })}
            </Typography>
          )}
        </Box>
      )}
    </Box>
  );
};
