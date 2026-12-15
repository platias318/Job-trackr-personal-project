import { Box, Container, Tab, Tabs, Typography } from "@mui/material";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { useTourActive } from "@/hooks/useTour";

import { dashboardPageStyles } from "../DashboardPage.styles";
import { ApplicationsTab } from "./ApplicationsTab/ApplicationsTab";
import { CVTab } from "./CVTab/CVTab";
import { StatsTab } from "./StatsTab/StatsTab";

interface IProps {
  name?: string;
}

export const DashboardPageContent = ({ name }: IProps) => {
  const { t } = useTranslation();

  const isTourActive = useTourActive();

  const [tab, setTab] = useState(0);
  const [tourWasActive, setTourWasActive] = useState(isTourActive);

  // Every tour step lives in the Applications tab, so a tour started from the
  // account menu has to bring that tab back. Adjusting during render keeps the
  // reset (the tab stays on Applications once the tour closes).
  if (isTourActive !== tourWasActive) {
    setTourWasActive(isTourActive);
    if (isTourActive) setTab(0);
  }

  return (
    <Container maxWidth="lg" sx={dashboardPageStyles.container}>
      <Typography variant="h4" fontWeight={700} sx={dashboardPageStyles.welcome}>
        {t("Dashboard.welcome")}, {name}!
      </Typography>

      <Box sx={dashboardPageStyles.tabs} data-tour="tour-tabs">
        <Tabs value={tab} onChange={(_, v) => setTab(v)} variant="fullWidth">
          <Tab label={t("Dashboard.applications")} />
          <Tab label={t("Dashboard.myDocuments")} />
          <Tab label={t("Dashboard.stats.tab")} />
        </Tabs>
      </Box>

      {tab === 0 && <ApplicationsTab />}
      {tab === 1 && <CVTab />}
      {tab === 2 && <StatsTab />}
    </Container>
  );
};
