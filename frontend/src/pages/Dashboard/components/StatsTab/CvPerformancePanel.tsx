import { Box, Typography } from "@mui/material";
import { useTranslation } from "react-i18next";

import type { CV } from "@/types/cv.types";
import { cvDisplayName } from "@/utils/cv";
import type { ICvStats } from "@/utils/stats";

import { statsTabStyles } from "./StatsTab.styles";

interface IProps {
  rows: ICvStats[];
  cvs: CV[];
}

// Compares CV versions by how often they led to a reply or an interview.
// Rendered only when the user has at least one CV.
export const CvPerformancePanel = ({ rows, cvs }: IProps) => {
  const { t } = useTranslation();

  const anyLinked = rows.some((row) => row.cvId !== null && row.sent > 0);

  const labelFor = (row: ICvStats): string => {
    const cv = cvs.find((c) => c.id === row.cvId);
    return cv ? cvDisplayName(cv) : t("Dashboard.stats.cvNoneBucket");
  };

  return (
    <Box sx={statsTabStyles.panel}>
      <Typography variant="subtitle1" fontWeight={700}>
        {t("Dashboard.stats.cvPerformance")}
      </Typography>
      <Typography variant="caption" color="text.secondary">
        {t("Dashboard.stats.cvPerformanceHint")}
      </Typography>

      {!anyLinked && (
        <Typography variant="body2" color="text.secondary" mt={2}>
          {t("Dashboard.stats.cvEmptyHint")}
        </Typography>
      )}

      <Box mt={2}>
        {rows.map((row) => {
          const label = labelFor(row);
          return (
            <Box
              key={row.cvId ?? "none"}
              sx={statsTabStyles.cvRow}
              data-testid="cv-stats-row"
            >
              <Box display="flex" justifyContent="space-between" gap={1}>
                <Typography variant="body2" fontWeight={600} noWrap>
                  {label}
                </Typography>
                <Typography variant="body2" color="text.secondary" noWrap>
                  {t("Dashboard.stats.cvSent", { count: row.sent })}
                </Typography>
              </Box>
              <Box
                sx={statsTabStyles.barTrack}
                role="img"
                aria-label={`${label}: ${row.interviewRate}%`}
              >
                <Box
                  sx={{
                    ...statsTabStyles.barFill,
                    width: `${row.interviewRate}%`,
                    backgroundColor: "primary.main",
                  }}
                />
              </Box>
              <Typography variant="caption" color="text.secondary">
                {t("Dashboard.stats.cvRates", {
                  interview: row.interviewRate,
                  response: row.responseRate,
                })}
              </Typography>
            </Box>
          );
        })}
      </Box>
    </Box>
  );
};
