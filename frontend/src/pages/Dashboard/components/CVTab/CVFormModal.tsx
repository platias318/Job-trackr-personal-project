import {
  Box,
  Button,
  Checkbox,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  TextField,
  Typography,
  useMediaQuery,
  useTheme,
} from "@mui/material";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";

import {
  type CreateCVPayload,
  type CV,
  type CVFormState,
  type CVKind,
  MAX_CV_SIZE_BYTES,
  type UpdateCVPayload,
} from "@/types/cv.types";

interface IProps {
  open: boolean;
  kind: CVKind;
  onClose: () => void;
  onSubmit: (payload: CreateCVPayload) => Promise<void>;
  onUpdate: (payload: UpdateCVPayload) => Promise<void>;
  onReplaceFile: (file: File) => Promise<void>;
  editingCV?: CV | null;
}

const TITLE_KEYS: Record<CVKind, string> = {
  resume: "Dashboard.CVTab.AddDeleteCVDialog.addResume",
  cover_letter: "Dashboard.CVTab.AddDeleteCVDialog.addCoverLetter",
  reference: "Dashboard.CVTab.AddDeleteCVDialog.addReference",
};

const PICK_FILE_KEYS = {
  create: "Dashboard.CVTab.AddDeleteCVDialog.clickToSelectPDF",
  edit: "Dashboard.CVTab.AddDeleteCVDialog.replacePDF",
} as const;

const emptyForm: CVFormState = {
  name: "",
  version_label: "",
  notes: "",
  is_default: false,
  file: null,
};

export const CVFormModal = ({
  open,
  kind,
  onClose,
  onSubmit,
  onUpdate,
  onReplaceFile,
  editingCV,
}: IProps) => {
  const { t } = useTranslation();
  const theme = useTheme();
  const fullScreen = useMediaQuery(theme.breakpoints.down("sm"));

  const [form, setForm] = useState<CVFormState>(emptyForm);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (editingCV) {
      setForm({
        name: editingCV.name,
        version_label: editingCV.version_label ?? "",
        notes: editingCV.notes ?? "",
        is_default: editingCV.is_default,
        file: null,
      });
    } else {
      setForm(emptyForm);
    }
    setError(null);
  }, [editingCV, open]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.type !== "application/pdf") {
      setError(t("Dashboard.CVTab.AddDeleteCVDialog.onlyPdfFilesAllowed"));
      return;
    }
    if (file.size > MAX_CV_SIZE_BYTES) {
      setError(t("Dashboard.CVTab.AddDeleteCVDialog.fileTooLarge"));
      return;
    }
    setError(null);
    setForm((prev) => ({ ...prev, file }));
  };

  const handleSubmit = async () => {
    if (!form.name.trim()) {
      setError(t("Dashboard.CVTab.AddDeleteCVDialog.nameRequired"));
      return;
    }
    if (!editingCV && !form.file) {
      setError(t("Dashboard.CVTab.AddDeleteCVDialog.selectAPdfFile"));
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      if (editingCV) {
        await onUpdate({
          name: form.name,
          version_label: form.version_label || undefined,
          notes: form.notes || undefined,
          is_default: form.is_default,
        });
        // An empty picker keeps the stored PDF; a chosen one replaces it.
        if (form.file) await onReplaceFile(form.file);
      } else {
        await onSubmit({
          kind,
          file: form.file!,
          name: form.name,
          version_label: form.version_label || undefined,
          notes: form.notes || undefined,
          is_default: form.is_default,
        });
      }
      onClose();
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : t("Dashboard.CVTab.saveFailed"),
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      fullWidth
      maxWidth="sm"
      fullScreen={fullScreen}
    >
      <DialogTitle>
        {editingCV
          ? t("Dashboard.CVTab.AddDeleteCVDialog.editDocument")
          : t(TITLE_KEYS[kind])}
      </DialogTitle>
      <DialogContent>
        <Box display="flex" flexDirection="column" gap={2} pt={1}>
          <Box>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/pdf"
              style={{ display: "none" }}
              onChange={handleFileChange}
            />
            <Button
              variant="outlined"
              fullWidth
              onClick={() => fileInputRef.current?.click()}
              sx={{ py: 2, borderStyle: "dashed" }}
            >
              {form.file
                ? `📄 ${form.file.name}`
                : t(editingCV ? PICK_FILE_KEYS.edit : PICK_FILE_KEYS.create)}
            </Button>
            {form.file && (
              <Typography
                variant="caption"
                color="text.secondary"
                display="block"
                mt={0.5}
              >
                {(form.file.size / 1024).toFixed(0)} KB
              </Typography>
            )}
            {!form.file && editingCV && (
              <Typography
                variant="caption"
                color="text.disabled"
                display="block"
                mt={0.5}
              >
                {t("Dashboard.CVTab.AddDeleteCVDialog.replacePDFHint")}
              </Typography>
            )}
          </Box>

          <TextField
            label={t("Dashboard.CVTab.AddDeleteCVDialog.name")}
            value={form.name}
            onChange={(e) =>
              setForm((prev) => ({
                ...prev,
                name: e.target.value,
              }))
            }
            fullWidth
            placeholder={t("Dashboard.CVTab.AddDeleteCVDialog.namePlaceholder")}
            error={!!error && !form.name.trim()}
          />
          <TextField
            label={t("Dashboard.CVTab.AddDeleteCVDialog.label")}
            value={form.version_label}
            onChange={(e) =>
              setForm((prev) => ({
                ...prev,
                version_label: e.target.value,
              }))
            }
            fullWidth
            placeholder={t(
              "Dashboard.CVTab.AddDeleteCVDialog.labelPlaceholder",
            )}
          />
          <TextField
            label={t("Dashboard.CVTab.AddDeleteCVDialog.notes")}
            value={form.notes}
            onChange={(e) =>
              setForm((prev) => ({
                ...prev,
                notes: e.target.value,
              }))
            }
            fullWidth
            multiline
            rows={3}
            placeholder={t("Dashboard.CVTab.AddDeleteCVDialog.reminders")}
          />
          {kind !== "reference" && (
            <FormControlLabel
              control={
                <Checkbox
                  checked={form.is_default}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      is_default: e.target.checked,
                    }))
                  }
                />
              }
              label={t("Dashboard.CVTab.AddDeleteCVDialog.setAsDefault")}
            />
          )}

          {error && (
            <Box color="error.main" fontSize="0.875rem">
              {error}
            </Box>
          )}
        </Box>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={onClose} disabled={submitting}>
          {t("Dashboard.CVTab.cancel")}
        </Button>
        <Button
          variant="contained"
          onClick={handleSubmit}
          disabled={submitting}
          startIcon={submitting ? <CircularProgress size={16} /> : null}
        >
          {editingCV
            ? t("Dashboard.CVTab.AddDeleteCVDialog.saveChanges")
            : t("Dashboard.CVTab.AddDeleteCVDialog.uploadDocument")}
        </Button>
      </DialogActions>
    </Dialog>
  );
};
