import { Box, Typography } from "@mui/material";
import { useTranslation } from "react-i18next";

import type { IFunnel } from "@/utils/history";

import { statsTabStyles } from "./StatsTab.styles";

interface IProps {
  funnel: IFunnel;
}

const STAGES: { key: keyof IFunnel; labelKey: string }[] = [
  { key: "applied", labelKey: "funnelApplied" },
  { key: "responded", labelKey: "funnelResponded" },
  { key: "interview", labelKey: "funnelInterview" },
  { key: "offer", labelKey: "funnelOffer" },
];

// Applications that ever reached each stage, with the share of the stage
// before it. Deleted applications count too, through their history.
export const FunnelPanel = ({ funnel }: IProps) => {
  const { t } = useTranslation();

  return (
    <Box sx={statsTabStyles.panel}>
      <Typography variant="subtitle1" fontWeight={700}>
        {t("Dashboard.stats.funnel")}
      </Typography>
      <Typography variant="caption" color="text.secondary">
        {t("Dashboard.stats.funnelHint")}
      </Typography>

      <Box mt={2}>
        {STAGES.map(({ key, labelKey }, index) => {
          const count = funnel[key];
          const previous = index === 0 ? count : funnel[STAGES[index - 1].key];
          const share =
            index === 0 || previous === 0
              ? null
              : Math.round((count / previous) * 100);
          const width =
            funnel.applied === 0 ? 0 : (count / funnel.applied) * 100;
          const label = t(`Dashboard.stats.${labelKey}`);

          return (
            <Box key={key} sx={statsTabStyles.barRow} data-testid="funnel-row">
              <Typography sx={statsTabStyles.barLabel}>{label}</Typography>
              <Box
                sx={statsTabStyles.barTrack}
                role="img"
                aria-label={`${label}: ${count}`}
              >
                <Box
                  sx={{
                    ...statsTabStyles.barFill,
                    width: `${width}%`,
                    backgroundColor: "primary.main",
                    opacity: 1 - index * 0.2,
                  }}
                />
              </Box>
              <Typography sx={statsTabStyles.barCount}>
                {count}
                {share !== null && (
                  <Typography
                    component="span"
                    variant="caption"
                    color="text.secondary"
                    display="block"
                  >
                    {share}%
                  </Typography>
                )}
              </Typography>
            </Box>
          );
        })}
      </Box>
    </Box>
  );
};
