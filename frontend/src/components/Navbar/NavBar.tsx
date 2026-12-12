import { WorkOutline } from "@mui/icons-material";
import { Box, Typography } from "@mui/material";
import { Link as RouterLink } from "react-router-dom";

import { useAuth } from "@/hooks/useAuth";

import { AccountMenu } from "./AccountMenu";
import { navbarStyles } from "./NavBar.styles";

export const Navbar = () => {
  const { isAuthenticated } = useAuth();

  return (
    <Box component="nav" sx={navbarStyles.root}>
      <Box
        component={RouterLink}
        to={isAuthenticated ? "/dashboard" : "/"}
        sx={navbarStyles.brand}
      >
        <Box sx={navbarStyles.mark} className="brand-mark">
          <WorkOutline fontSize="inherit" />
        </Box>
        <Typography
          className="brand-text"
          variant="h6"
          fontWeight={700}
          letterSpacing={-0.5}
          sx={navbarStyles.brandText}
        >
          Job Trackr
        </Typography>
      </Box>
      <Box sx={navbarStyles.rightSlot}>
        <AccountMenu />
      </Box>
    </Box>
  );
};
