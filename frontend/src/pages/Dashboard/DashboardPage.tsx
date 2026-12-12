import { Box } from "@mui/material";

import { Footer } from "@/components/Footer/Footer";
import { Navbar } from "@/components/Navbar/NavBar";
import { TourProvider } from "@/components/Tour/TourProvider";
import { useAuth } from "@/hooks/useAuth";

import { DashboardPageContent } from "../Dashboard/components/DashboardPageContent";
import { dashboardPageStyles } from "./DashboardPage.styles";

export const DashboardPage = () => {
  const { user } = useAuth();

  return (
    <Box sx={dashboardPageStyles.root}>
      <TourProvider>
        <Navbar />
        <Box flex={1}>
          <DashboardPageContent name={user?.name} />
        </Box>
        <Footer />
      </TourProvider>
    </Box>
  );
};
