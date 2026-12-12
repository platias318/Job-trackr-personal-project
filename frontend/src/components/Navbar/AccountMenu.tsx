import {
  Check,
  HelpOutline,
  KeyboardArrowDown,
  LogoutOutlined,
  SettingsOutlined,
} from "@mui/icons-material";
import {
  Box,
  Button,
  Divider,
  List,
  ListItemButton,
  Popover,
  Switch,
  Typography,
} from "@mui/material";
import type { MouseEvent } from "react";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { useAuth } from "@/hooks/useAuth";
import { useThemeMode } from "@/hooks/useThemeMode";
import { useTourStart } from "@/hooks/useTour";

import { accountMenuStyles } from "./AccountMenu.styles";

const LANGUAGES = [
  { code: "en", label: "English" },
  { code: "el", label: "Ελληνικά" },
];

export const AccountMenu = () => {
  const { t, i18n } = useTranslation();
  const { user, logout } = useAuth();
  const { isDark, toggleTheme } = useThemeMode();
  const startTour = useTourStart();

  const [anchorEl, setAnchorEl] = useState<HTMLElement | null>(null);

  const open = Boolean(anchorEl);
  const menuId = "account-menu";
  const triggerLabel = user
    ? t("Account.label")
    : t("Account.loggedOutLabel");

  const handleTriggerClick = (event: MouseEvent<HTMLElement>) => {
    if (open) {
      setAnchorEl(null);
      return;
    }

    setAnchorEl(event.currentTarget);
  };

  const handleStartTour = () => {
    setAnchorEl(null);
    startTour?.();
  };

  return (
    <>
      <Button
        disableRipple
        onClick={handleTriggerClick}
        aria-haspopup="true"
        aria-expanded={open ? true : undefined}
        aria-controls={open ? menuId : undefined}
        aria-label={triggerLabel}
        data-tour="tour-account"
        sx={accountMenuStyles.trigger}
      >
        {user ? (
          <Typography
            component="span"
            title={user.name}
            sx={accountMenuStyles.triggerName}
          >
            {user.name}
          </Typography>
        ) : (
          <SettingsOutlined fontSize="small" />
        )}
        <KeyboardArrowDown sx={accountMenuStyles.chevron(open)} />
      </Button>

      <Popover
        id={menuId}
        open={open}
        anchorEl={anchorEl}
        onClose={() => setAnchorEl(null)}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
        transformOrigin={{ vertical: "top", horizontal: "right" }}
        slotProps={{
          paper: {
            elevation: 3,
            role: "dialog",
            "aria-label": triggerLabel,
            sx: accountMenuStyles.paper,
          },
        }}
      >
        {user && (
          <>
            <Box sx={accountMenuStyles.identity}>
              <Typography variant="subtitle1" fontWeight={700} noWrap>
                {user.name}
              </Typography>
              <Typography
                variant="body2"
                color="text.secondary"
                noWrap
                title={user.email}
                sx={accountMenuStyles.email}
              >
                {user.email}
              </Typography>
            </Box>
            <Divider />
          </>
        )}

        {user && startTour && (
          <>
            <Box sx={accountMenuStyles.section}>
              <List disablePadding>
                <ListItemButton
                  onClick={handleStartTour}
                  sx={accountMenuStyles.actionRow}
                >
                  <HelpOutline sx={accountMenuStyles.actionIcon} />
                  <Typography variant="body2">
                    {t("Account.howItWorks")}
                  </Typography>
                </ListItemButton>
              </List>
            </Box>
            <Divider />
          </>
        )}

        <Box sx={accountMenuStyles.section}>
          <Typography variant="caption" sx={accountMenuStyles.sectionCaption}>
            {t("Account.appearance")}
          </Typography>
          <Box sx={accountMenuStyles.appearanceRow}>
            <Typography variant="body2">{t("Account.darkMode")}</Typography>
            <Switch
              size="small"
              checked={isDark}
              onChange={toggleTheme}
              slotProps={{ input: { "aria-label": t("Account.darkMode") } }}
            />
          </Box>
        </Box>

        <Box sx={accountMenuStyles.section}>
          <Typography variant="caption" sx={accountMenuStyles.sectionCaption}>
            {t("Account.language")}
          </Typography>
          <List disablePadding>
            {LANGUAGES.map(({ code, label }) => {
              const isActive = i18n.language?.startsWith(code);

              return (
                <ListItemButton
                  key={code}
                  onClick={() => i18n.changeLanguage(code)}
                  aria-pressed={isActive}
                  sx={accountMenuStyles.languageRow}
                >
                  <Typography variant="body2">{label}</Typography>
                  <Check sx={accountMenuStyles.languageCheck(isActive)} />
                </ListItemButton>
              );
            })}
          </List>
        </Box>

        {user && (
          <>
            <Divider />
            <Button
              fullWidth
              color="error"
              onClick={logout}
              startIcon={<LogoutOutlined />}
              sx={accountMenuStyles.logoutButton}
            >
              {t("Account.logout")}
            </Button>
          </>
        )}
      </Popover>
    </>
  );
};
