import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  MenuItem,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
  useMediaQuery,
  useTheme,
} from "@mui/material";
import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";

import {
  type Application,
  type ApplicationStatus,
  type CreateApplicationPayload,
  type JobDraft,
  STATUS_TRANSLATION_KEYS,
  type StatusLayoutEntry,
} from "@/types/application.types";
import type { CV } from "@/types/cv.types";
import { cvDisplayName } from "@/utils/cv";
import {
  addDaysString,
  dateOnly,
  DEFAULT_FOLLOW_UP_DAYS,
  FOLLOW_UP_STATUSES,
  todayString,
} from "@/utils/followUp";
import { statusLayoutView } from "@/utils/statusLayout";

interface IProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (payload: CreateApplicationPayload) => Promise<void>;
  editingApplication?: Application | null;
  cvs: CV[];
  draft?: JobDraft | null;
  statusLayout?: StatusLayoutEntry[];
}

// A pre-filled form starts with no status: only the user knows how far along
// this application already is.
interface IFormState extends Omit<CreateApplicationPayload, "status"> {
  status: ApplicationStatus | "";
}

const DRAFT_STATUSES: ApplicationStatus[] = ["Applied", "Interview"];

const emptyForm: IFormState = {
  company_name: "",
  job_title: "",
  status: "Applied",
  date_applied: "",
  job_link: "",
  linkedin_link: "",
  notes: "",
  follow_up_date: "",
  cv_id: null,
};

export const ApplicationFormModal = ({
  open,
  onClose,
  onSubmit,
  editingApplication,
  cvs,
  draft,
  statusLayout,
}: IProps) => {
  const { t } = useTranslation();
  const theme = useTheme();
  const fullScreen = useMediaQuery(theme.breakpoints.down("sm"));

  // The form lists every status, in the user's order; hidden ones stay
  // selectable but are marked so the choice is an informed one.
  const { statusOrder, hiddenStatuses } = statusLayoutView(statusLayout);

  const [form, setForm] = useState<IFormState>(emptyForm);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // New applications start with the user's default CV selected.
  const defaultCvId = useMemo(
    () => cvs.find((cv) => cv.is_default)?.id ?? null,
    [cvs],
  );

  useEffect(() => {
    if (editingApplication) {
      setForm({
        company_name: editingApplication.company_name,
        job_title: editingApplication.job_title,
        status: editingApplication.status,
        date_applied: dateOnly(editingApplication.date_applied),
        job_link: editingApplication.job_link ?? "",
        linkedin_link: editingApplication.linkedin_link ?? "",
        notes: editingApplication.notes ?? "",
        follow_up_date: dateOnly(editingApplication.follow_up_date),
        cv_id: editingApplication.cv_id,
      });
    } else {
      setForm({
        ...emptyForm,
        date_applied: todayString(),
        cv_id: defaultCvId,
        ...(draft && { ...draft, status: "" }),
      });
    }
    setError(null);
  }, [editingApplication, draft, open, defaultCvId]);

  const set =
    (field: keyof CreateApplicationPayload) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setForm((prev) => ({ ...prev, [field]: e.target.value }));

  const isDraft = !editingApplication && !!draft;

  const changeStatus = (status: ApplicationStatus) =>
    setForm((p) => {
      let followUp = p.follow_up_date;
      if (!followUp && FOLLOW_UP_STATUSES.includes(status)) {
        followUp = addDaysString(DEFAULT_FOLLOW_UP_DAYS);
      } else if (
        // Undo the automatic date if the user changes their mind in a draft.
        isDraft &&
        status === "Applied" &&
        followUp === addDaysString(DEFAULT_FOLLOW_UP_DAYS)
      ) {
        followUp = "";
      }
      return { ...p, status, follow_up_date: followUp };
    });

  const handleSubmit = async () => {
    if (!form.company_name.trim() || !form.job_title.trim()) {
      setError(t("Dashboard.ApplicationsTab.companyAndTitleRequired"));
      return;
    }
    const { status } = form;
    if (!status) {
      setError(t("Dashboard.ApplicationsTab.pasteJob.chooseStatus"));
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await onSubmit({
        ...form,
        status,
        job_link: form.job_link || null,
        linkedin_link: form.linkedin_link || null,
        notes: form.notes || null,
        follow_up_date: form.follow_up_date || null,
        cv_id: form.cv_id ?? null,
      });
      onClose();
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : t("Dashboard.ApplicationsTab.saveFailed"),
      );
    } finally {
      setSubmitting(false);
    }
  };

  const notesLength = form.notes?.length ?? 0;

  return (
    <Dialog
      open={open}
      onClose={onClose}
      fullWidth
      maxWidth="sm"
      fullScreen={fullScreen}
    >
      <DialogTitle>
        {editingApplication
          ? t("Dashboard.ApplicationsTab.editApplication")
          : t("Dashboard.ApplicationsTab.addApplication")}
      </DialogTitle>
      <DialogContent>
        <Box display="flex" flexDirection="column" gap={2} pt={1}>
          {isDraft && (
            <Alert severity="info">
              {t("Dashboard.ApplicationsTab.pasteJob.review")}
            </Alert>
          )}
          <TextField
            label={t(
              "Dashboard.ApplicationsTab.AddDeleteApplicationDialog.companyName",
            )}
            value={form.company_name}
            onChange={set("company_name")}
            fullWidth
          />
          <TextField
            label={t(
              "Dashboard.ApplicationsTab.AddDeleteApplicationDialog.jobTitle",
            )}
            value={form.job_title}
            onChange={set("job_title")}
            fullWidth
          />
          {isDraft ? (
            <Box>
              <Typography variant="body2" color="text.secondary" mb={0.5}>
                {t("Dashboard.ApplicationsTab.pasteJob.chooseStatus")}
              </Typography>
              <ToggleButtonGroup
                exclusive
                fullWidth
                color="primary"
                value={form.status}
                aria-label={t("Dashboard.ApplicationsTab.status")}
                onChange={(_, status: ApplicationStatus | null) => {
                  if (status) changeStatus(status);
                }}
              >
                {DRAFT_STATUSES.map((s) => (
                  <ToggleButton key={s} value={s}>
                    {t(
                      `Dashboard.ApplicationsTab.${STATUS_TRANSLATION_KEYS[s]}`,
                    )}
                  </ToggleButton>
                ))}
              </ToggleButtonGroup>
            </Box>
          ) : (
            <TextField
              select
              label={t(
                "Dashboard.ApplicationsTab.AddDeleteApplicationDialog.status",
              )}
              value={form.status}
              fullWidth
              onChange={(e) =>
                changeStatus(e.target.value as ApplicationStatus)
              }
            >
              {statusOrder.map((s) => (
                <MenuItem key={s} value={s}>
                  {t(`Dashboard.ApplicationsTab.${STATUS_TRANSLATION_KEYS[s]}`)}
                  {hiddenStatuses.has(s) &&
                    ` ${t("Dashboard.ApplicationsTab.columnsHiddenSuffix")}`}
                </MenuItem>
              ))}
            </TextField>
          )}
          <TextField
            label={t(
              "Dashboard.ApplicationsTab.AddDeleteApplicationDialog.dateApplied",
            )}
            type="date"
            value={form.date_applied}
            onChange={set("date_applied")}
            fullWidth
            InputLabelProps={{ shrink: true }}
            helperText={
              isDraft
                ? t("Dashboard.ApplicationsTab.pasteJob.dateHelper")
                : undefined
            }
          />
          <TextField
            label={t(
              "Dashboard.ApplicationsTab.AddDeleteApplicationDialog.followUpDate",
            )}
            type="date"
            value={form.follow_up_date ?? ""}
            onChange={set("follow_up_date")}
            fullWidth
            InputLabelProps={{ shrink: true }}
            helperText={
              form.status && FOLLOW_UP_STATUSES.includes(form.status)
                ? t(
                    "Dashboard.ApplicationsTab.AddDeleteApplicationDialog.followUpHelper",
                  )
                : undefined
            }
          />
          <TextField
            select
            label={t("Dashboard.ApplicationsTab.AddDeleteApplicationDialog.cv")}
            value={form.cv_id ?? ""}
            onChange={(e) =>
              setForm((p) => ({
                ...p,
                cv_id: e.target.value === "" ? null : Number(e.target.value),
              }))
            }
            disabled={cvs.length === 0}
            helperText={
              cvs.length === 0
                ? t(
                    "Dashboard.ApplicationsTab.AddDeleteApplicationDialog.cvHelperNone",
                  )
                : undefined
            }
            fullWidth
          >
            <MenuItem value="">
              {t("Dashboard.ApplicationsTab.AddDeleteApplicationDialog.cvNone")}
            </MenuItem>
            {cvs.map((cv) => (
              <MenuItem key={cv.id} value={cv.id}>
                {cvDisplayName(cv)}
              </MenuItem>
            ))}
          </TextField>
          <TextField
            label={t(
              "Dashboard.ApplicationsTab.AddDeleteApplicationDialog.jobPostLink",
            )}
            value={form.job_link}
            onChange={set("job_link")}
            fullWidth
            placeholder="https://..."
          />
          <TextField
            label={t(
              "Dashboard.ApplicationsTab.AddDeleteApplicationDialog.linkedInLink",
            )}
            value={form.linkedin_link}
            onChange={set("linkedin_link")}
            fullWidth
            placeholder="https://linkedin.com/jobs/..."
          />
          <Box>
            <TextField
              label={t(
                "Dashboard.ApplicationsTab.AddDeleteApplicationDialog.notes",
              )}
              value={form.notes}
              onChange={set("notes")}
              fullWidth
              multiline
              rows={3}
              inputProps={{ maxLength: 500 }}
              placeholder={t(
                "Dashboard.ApplicationsTab.AddDeleteApplicationDialog.notesAboutApplication",
              )}
            />
            <Typography
              variant="caption"
              color={notesLength > 450 ? "warning.main" : "text.disabled"}
              display="block"
              textAlign="right"
            >
              {notesLength} / 500
            </Typography>
          </Box>
          {error && (
            <Box color="error.main" fontSize="0.875rem">
              {error}
            </Box>
          )}
        </Box>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={onClose} disabled={submitting}>
          {t("Dashboard.ApplicationsTab.cancel")}
        </Button>
        <Button
          variant="contained"
          onClick={handleSubmit}
          disabled={submitting}
          startIcon={submitting ? <CircularProgress size={16} /> : null}
        >
          {editingApplication
            ? t(
                "Dashboard.ApplicationsTab.AddDeleteApplicationDialog.saveChanges",
              )
            : t("Dashboard.ApplicationsTab.addApplication")}
        </Button>
      </DialogActions>
    </Dialog>
  );
};
