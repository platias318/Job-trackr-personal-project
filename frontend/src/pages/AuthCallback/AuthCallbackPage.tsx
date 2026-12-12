import { Box, CircularProgress } from "@mui/material";
import { useEffect } from "react";
import { useNavigate } from "react-router-dom";

import {
  updateClearUser,
  updateUser,
} from "@/components/redux/common/commonSlice";
import { clearTourSnooze } from "@/components/Tour/tourStorage";
import { authService } from "@/services/auth.service";
import { useAppDispatch } from "@/stores/hooks";

import { authCallbackPageStyles } from "./AuthCallbackPage.styles";

export const AuthCallbackPage = () => {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const code = params.get("code");

    if (!code) {
      navigate("/");
      return;
    }

    // Exchange code for cookie, then fetch user
    authService
      .exchange(code)
      .then(() => authService.getCurrentUser())
      .then((userData) => {
        // A tour left un-ticked last time comes back at the next sign-in.
        clearTourSnooze(userData.id);
        dispatch(updateUser(userData));
        navigate("/dashboard");
      })
      .catch(() => {
        dispatch(updateClearUser());
        navigate("/");
      });
  }, [navigate, dispatch]);

  return (
    <Box sx={authCallbackPageStyles.root}>
      <CircularProgress />
    </Box>
  );
};
