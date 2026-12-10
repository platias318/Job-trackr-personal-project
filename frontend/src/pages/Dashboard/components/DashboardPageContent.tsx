import { Box, Container, Tab, Tabs, Typography } from "@mui/material";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { dashboardPageStyles } from "../DashboardPage.styles";
import { ApplicationsTab } from "./ApplicationsTab/ApplicationsTab";
import { CVTab } from "./CVTab/CVTab";
import { StatsTab } from "./StatsTab/StatsTab";

interface IProps {
  name?: string;
}

export const DashboardPageContent = ({ name }: IProps) => {
  const { t } = useTranslation();

  const [tab, setTab] = useState(0);

  return (
    <Container maxWidth="lg" sx={dashboardPageStyles.container}>
      <Typography variant="h4" fontWeight={700} sx={dashboardPageStyles.welcome}>
        {t("Dashboard.welcome")}, {name}!
      </Typography>

      <Box sx={dashboardPageStyles.tabs}>
        <Tabs value={tab} onChange={(_, v) => setTab(v)} variant="fullWidth">
          <Tab label={t("Dashboard.applications")} />
          <Tab label={t("Dashboard.myCVs")} />
          <Tab label={t("Dashboard.stats.tab")} />
        </Tabs>
      </Box>

      {tab === 0 && <ApplicationsTab />}
      {tab === 1 && <CVTab />}
      {tab === 2 && <StatsTab />}
    </Container>
  );
};
