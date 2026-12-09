import { Box, Typography } from "@mui/material";
import { useTranslation } from "react-i18next";

import type { IRepeatCompany } from "@/utils/history";

import { repeatCompaniesStyles } from "./RepeatCompaniesPanel.styles";
import { statsTabStyles } from "./StatsTab.styles";

interface IProps {
  rows: IRepeatCompany[];
}

// Companies that got more than one application, and how many of those got
// as far as an interview. Deleted applications are not included: only their
// outcome survives, never the company name.
export const RepeatCompaniesPanel = ({ rows }: IProps) => {
  const { t } = useTranslation();

  return (
    <Box sx={statsTabStyles.panel}>
      <Typography variant="subtitle1" fontWeight={700}>
        {t("Dashboard.stats.repeatCompanies")}
      </Typography>
      <Typography variant="caption" color="text.secondary">
        {t("Dashboard.stats.repeatCompaniesHint")}
      </Typography>

      <Box mt={2}>
        {rows.map((company) => (
          <Box
            key={company.name}
            sx={repeatCompaniesStyles.row}
            data-testid="repeat-row"
          >
            <Typography variant="body2" fontWeight={600} noWrap>
              {company.name}
            </Typography>
            <Box sx={repeatCompaniesStyles.counts}>
              <Typography variant="body2" fontWeight={700}>
                {t("Dashboard.stats.repeatCount", { count: company.count })}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                {t("Dashboard.stats.repeatInterviews", {
                  count: company.interviews,
                })}
              </Typography>
            </Box>
          </Box>
        ))}
      </Box>
    </Box>
  );
};
