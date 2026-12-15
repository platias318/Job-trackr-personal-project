import {
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
} from "@mui/material";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import {
  type Application,
  STATUS_TRANSLATION_KEYS,
} from "@/types/application.types";

import { statusCleanupDialogStyles } from "./StatusCleanupDialog.styles";

interface IProps {
  app: Application | null;
  onKeep: () => void;
  onDelete: (id: number) => Promise<void>;
}

// Offered right after a move to Rejected/Declined: the status change is saved
// first so the outcome counts in the history stats, then the user chooses
// whether the row itself should be removed.
export const StatusCleanupDialog = ({ app, onKeep, onDelete }: IProps) => {
  const { t } = useTranslation();
  const [loading, setLoading] = useState(false);

  const statusLabel = app
    ? t(`Dashboard.ApplicationsTab.${STATUS_TRANSLATION_KEYS[app.status]}`)
    : "";

  const handleDelete = async () => {
    if (!app) return;
    setLoading(true);
    try {
      await onDelete(app.id);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog
      open={!!app}
      onClose={() => {
        if (!loading) onKeep();
      }}
    >
      <DialogTitle>
        {t("Dashboard.ApplicationsTab.StatusCleanupDialog.title")}
      </DialogTitle>
      <DialogContent>
        <DialogContentText>
          {t("Dashboard.ApplicationsTab.StatusCleanupDialog.body", {
            company: app?.company_name ?? "",
            status: statusLabel,
          })}
        </DialogContentText>
        <DialogContentText sx={statusCleanupDialogStyles.note}>
          {t("Dashboard.ApplicationsTab.StatusCleanupDialog.statsNote", {
            status: statusLabel,
          })}
        </DialogContentText>
      </DialogContent>
      <DialogActions sx={statusCleanupDialogStyles.actions}>
        <Button onClick={onKeep} disabled={loading}>
          {t("Dashboard.ApplicationsTab.StatusCleanupDialog.keep")}
        </Button>
        <Button
          color="error"
          variant="contained"
          onClick={handleDelete}
          disabled={loading}
          startIcon={loading ? <CircularProgress size={16} /> : null}
        >
          {t("Dashboard.ApplicationsTab.delete")}
        </Button>
      </DialogActions>
    </Dialog>
  );
};
