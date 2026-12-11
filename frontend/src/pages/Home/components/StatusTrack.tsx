import { Box, Typography } from "@mui/material";
import { Fragment } from "react";
import { useTranslation } from "react-i18next";

import { statusTrackStyles } from "./StatusTrack.styles";

const STAGES = [
  { key: "applied", color: "#2196f3" },
  { key: "interview", color: "#9c27b0" },
  { key: "offer", color: "#4caf50" },
] as const;

export const StatusTrack = () => {
  const { t } = useTranslation();

  return (
    <Box sx={statusTrackStyles.root} role="list">
      {STAGES.map((stage, index) => (
        <Fragment key={stage.key}>
          {index > 0 && (
            <Box
              aria-hidden="true"
              sx={statusTrackStyles.connector(
                STAGES[index - 1].color,
                stage.color,
              )}
            />
          )}
          <Box role="listitem" sx={statusTrackStyles.item}>
            <Box aria-hidden="true" sx={statusTrackStyles.dot(stage.color)} />
            <Typography component="span" sx={statusTrackStyles.label}>
              {t(`Dashboard.ApplicationsTab.${stage.key}`)}
            </Typography>
          </Box>
        </Fragment>
      ))}
    </Box>
  );
};
