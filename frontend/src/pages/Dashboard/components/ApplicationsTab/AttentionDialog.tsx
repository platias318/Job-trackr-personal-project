import {
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Typography,
} from "@mui/material";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import {
  type Application,
  STATUS_META,
  STATUS_TRANSLATION_KEYS,
} from "@/types/application.types";
import type { IAttentionSuggestion } from "@/utils/attention";

import { attentionDialogStyles } from "./AttentionDialog.styles";

interface IProps {
  open: boolean;
  suggestions: IAttentionSuggestion[];
  onClose: () => void;
  onKeep: (app: Application) => void;
  onMoveToGhosted: (app: Application) => void | Promise<void>;
  onFollowUp: (app: Application) => void | Promise<void>;
  onEdit: (app: Application) => void;
  onDelete: (app: Application) => void | Promise<void>;
}

export const AttentionDialog = ({
  open,
  suggestions,
  onClose,
  onKeep,
  onMoveToGhosted,
  onFollowUp,
  onEdit,
  onDelete,
}: IProps) => {
  const { t } = useTranslation();
  const [busyId, setBusyId] = useState<number | null>(null);
  const busy = busyId !== null;

  const run = async (
    app: Application,
    action: (app: Application) => void | Promise<void>,
  ) => {
    if (busy) return;
    setBusyId(app.id);
    try {
      await action(app);
    } catch {
      // The caller has already shown the error toast; keep the row for retry.
    } finally {
      setBusyId(null);
    }
  };

  return (
    <Dialog
      open={open}
      onClose={() => {
        if (!busy) onClose();
      }}
      fullWidth
      maxWidth="sm"
    >
      <DialogTitle>
        {t("Dashboard.Attention.title", { count: suggestions.length })}
      </DialogTitle>
      <DialogContent sx={attentionDialogStyles.content}>
        <Typography
          variant="body2"
          color="text.secondary"
          sx={attentionDialogStyles.description}
        >
          {t("Dashboard.Attention.description")}
        </Typography>
        <Box sx={attentionDialogStyles.list}>
          {suggestions.map(({ application: app, kind, days }) => {
            const statusLabel = t(
              `Dashboard.ApplicationsTab.${STATUS_TRANSLATION_KEYS[app.status]}`,
            );

            return (
              <Box
                key={app.id}
                data-testid={`attention-row-${app.id}`}
                sx={attentionDialogStyles.row}
              >
                <Box sx={attentionDialogStyles.info}>
                  <Typography variant="subtitle2" fontWeight={600} noWrap>
                    {app.company_name}
                  </Typography>
                  <Typography variant="body2" color="text.secondary" noWrap>
                    {app.job_title}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {STATUS_META[app.status].emoji} {statusLabel} ·{" "}
                    {t("Dashboard.Attention.days", { count: days })}
                  </Typography>
                </Box>
                <Box sx={attentionDialogStyles.actions}>
                  {/* Each row only offers what makes sense for its status. */}
                  {kind === "applied" && (
                    <Button
                      size="small"
                      variant="contained"
                      disabled={busy}
                      onClick={() => void run(app, onMoveToGhosted)}
                    >
                      {t("Dashboard.Attention.moveToGhosted")}
                    </Button>
                  )}
                  {kind === "stuck" && (
                    <>
                      <Button
                        size="small"
                        variant="contained"
                        disabled={busy}
                        onClick={() => void run(app, onFollowUp)}
                      >
                        {t("Dashboard.Attention.followUp")}
                      </Button>
                      <Button
                        size="small"
                        variant="outlined"
                        disabled={busy}
                        onClick={() => void run(app, onMoveToGhosted)}
                      >
                        {t("Dashboard.Attention.moveToGhosted")}
                      </Button>
                    </>
                  )}
                  {kind === "offer" && (
                    <Button
                      size="small"
                      variant="contained"
                      disabled={busy}
                      onClick={() => onEdit(app)}
                    >
                      {t("Dashboard.ApplicationsTab.editTooltip")}
                    </Button>
                  )}
                  {kind === "ghosted" && (
                    <Button
                      size="small"
                      variant="contained"
                      color="error"
                      disabled={busy}
                      onClick={() => void run(app, onDelete)}
                    >
                      {t("Dashboard.ApplicationsTab.delete")}
                    </Button>
                  )}
                  <Button
                    size="small"
                    disabled={busy}
                    onClick={() => onKeep(app)}
                  >
                    {t("Dashboard.Attention.keep")}
                  </Button>
                </Box>
              </Box>
            );
          })}
        </Box>
      </DialogContent>
      <DialogActions sx={attentionDialogStyles.footer}>
        <Button onClick={onClose} disabled={busy}>
          {t("Dashboard.Attention.close")}
        </Button>
      </DialogActions>
    </Dialog>
  );
};
