import { Box, Typography } from "@mui/material";
import { useTranslation } from "react-i18next";

import {
  APPLICATION_STATUSES,
  STATUS_META,
  STATUS_TRANSLATION_KEYS,
} from "@/types/application.types";
import type { IMonthBucket } from "@/utils/history";

import { statsTabStyles } from "./StatsTab.styles";
import { statusOverTimeStyles } from "./StatusOverTimePanel.styles";

interface IProps {
  buckets: IMonthBucket[];
}

// Stacked monthly bars of how many applications entered each status. Unlike
// the by-status panel this shows the shape over time, not just the total.
export const StatusOverTimePanel = ({ buckets }: IProps) => {
  const { t, i18n } = useTranslation();

  const max = Math.max(...buckets.map((bucket) => bucket.total), 1);
  const present = APPLICATION_STATUSES.filter((status) =>
    buckets.some((bucket) => bucket.counts[status] > 0),
  );

  const statusLabel = (status: (typeof APPLICATION_STATUSES)[number]) =>
    t(`Dashboard.ApplicationsTab.${STATUS_TRANSLATION_KEYS[status]}`);

  return (
    <Box sx={statsTabStyles.panel}>
      <Typography variant="subtitle1" fontWeight={700}>
        {t("Dashboard.stats.statusOverTime")}
      </Typography>
      <Typography variant="caption" color="text.secondary">
        {t("Dashboard.stats.statusOverTimeHint")}
      </Typography>

      {present.length === 0 ? (
        <Typography variant="body2" color="text.secondary" mt={2}>
          {t("Dashboard.stats.monthsEmpty")}
        </Typography>
      ) : (
        <>
          <Box sx={statusOverTimeStyles.chart}>
            {buckets.map((bucket) => (
              <Box
                key={bucket.month}
                sx={statusOverTimeStyles.column}
                data-testid="month-column"
              >
                <Typography variant="caption" fontWeight={700}>
                  {bucket.total > 0 ? bucket.total : ""}
                </Typography>
                <Box
                  sx={statusOverTimeStyles.plot}
                  role="img"
                  aria-label={`${bucket.month}: ${bucket.total}`}
                >
                  {APPLICATION_STATUSES.map((status) => {
                    const count = bucket.counts[status];
                    if (count === 0) return null;
                    return (
                      <Box
                        key={status}
                        sx={{
                          ...statusOverTimeStyles.segment,
                          height: `${(count / max) * 100}%`,
                          backgroundColor: STATUS_META[status].color,
                        }}
                        title={`${statusLabel(status)}: ${count}`}
                      />
                    );
                  })}
                </Box>
                <Typography variant="caption" color="text.secondary" noWrap>
                  {new Date(`${bucket.month}-01T00:00:00`).toLocaleDateString(
                    i18n.resolvedLanguage,
                    { month: "short", year: "2-digit" },
                  )}
                </Typography>
              </Box>
            ))}
          </Box>

          <Box sx={statusOverTimeStyles.legend}>
            {present.map((status) => (
              <Box key={status} sx={statusOverTimeStyles.legendItem}>
                <Box
                  sx={{
                    ...statusOverTimeStyles.dot,
                    backgroundColor: STATUS_META[status].color,
                  }}
                />
                <Typography variant="caption" color="text.secondary">
                  {statusLabel(status)}
                </Typography>
              </Box>
            ))}
          </Box>
        </>
      )}
    </Box>
  );
};
