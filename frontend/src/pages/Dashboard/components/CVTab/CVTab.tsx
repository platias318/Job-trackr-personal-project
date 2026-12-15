import AddIcon from "@mui/icons-material/Add";
import DescriptionOutlinedIcon from "@mui/icons-material/DescriptionOutlined";
import { Alert, Box, Button, Skeleton, Tooltip, Typography } from "@mui/material";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "react-toastify";

import { useCVs } from "@/hooks/useCVs";
import {
  type CreateCVPayload,
  type CV,
  CV_KINDS,
  type CVKind,
  KIND_TRANSLATION_KEYS,
  type UpdateCVPayload,
} from "@/types/cv.types";

import { CVCard } from "./CVCard";
import { CVFormModal } from "./CVFormModal";
import { CVPreviewDialog } from "./CVPreviewDialog";
import { cvTabStyles } from "./CVTab.styles";
import { DeleteCVDialog } from "./DeleteCVDialog";

const ADD_LABEL_KEYS: Record<CVKind, string> = {
  resume: "Dashboard.CVTab.addResume",
  cover_letter: "Dashboard.CVTab.addCoverLetter",
  reference: "Dashboard.CVTab.addReference",
};

const EMPTY_LABEL_KEYS: Record<CVKind, string> = {
  resume: "Dashboard.CVTab.noResumesYet",
  cover_letter: "Dashboard.CVTab.noCoverLettersYet",
  reference: "Dashboard.CVTab.noReferencesYet",
};

export const CVTab = () => {
  const { t } = useTranslation();

  const {
    cvs,
    loading,
    error,
    create,
    update,
    replaceFile,
    remove,
    atLimit,
    count,
    limit,
  } = useCVs();

  const [modalOpen, setModalOpen] = useState(false);
  const [creatingKind, setCreatingKind] = useState<CVKind>("resume");
  const [editingCV, setEditingCV] = useState<CV | null>(null);
  const [deletingCV, setDeletingCV] = useState<CV | null>(null);
  const [previewingCV, setPreviewingCV] = useState<CV | null>(null);

  const handleOpenCreate = (kind: CVKind) => {
    setEditingCV(null);
    setCreatingKind(kind);
    setModalOpen(true);
  };

  const handleOpenEdit = (cv: CV) => {
    setEditingCV(cv);
    setModalOpen(true);
  };

  const handleSubmit = async (payload: CreateCVPayload) => {
    await create(payload);
    toast.success(t("Toasts.cvCreated"));
  };

  const handleUpdate = async (payload: UpdateCVPayload) => {
    if (!editingCV) return;
    await update(editingCV.id, payload);
    toast.success(t("Toasts.cvUpdated"));
  };

  const handleReplaceFile = async (file: File) => {
    if (!editingCV) return;
    await replaceFile(editingCV.id, file);
    toast.success(t("Toasts.cvFileReplaced"));
  };

  const handleDelete = async (id: number) => {
    try {
      await remove(id);
      toast.success(t("Toasts.cvDeleted"));
    } catch {
      toast.error(t("Toasts.cvDeleteFailed"));
    }
  };

  return (
    <Box>
      <Box sx={cvTabStyles.header}>
        <Box>
          <Typography variant="h6" fontWeight={600}>
            {t("Dashboard.CVTab.myDocuments")}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {t("Dashboard.CVTab.documentsUsed", { count, limit })}
          </Typography>
          <Typography variant="caption" color="text.disabled">
            {t("Dashboard.CVTab.documentsHint")}
          </Typography>
        </Box>
      </Box>

      {atLimit && (
        <Alert severity="warning" sx={{ mb: 2 }}>
          {t("Dashboard.CVTab.atLimitWarning", { limit })}
        </Alert>
      )}

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {t(error)}
        </Alert>
      )}

      {loading && (
        <Box sx={cvTabStyles.grid}>
          <Skeleton variant="rounded" height={180} />
          <Skeleton variant="rounded" height={180} />
          <Skeleton variant="rounded" height={180} />
        </Box>
      )}

      {!loading && (
        <Box sx={cvTabStyles.sections}>
          {CV_KINDS.map((kind) => {
            const kindCVs = cvs.filter((cv) => cv.kind === kind);

            return (
              <Box key={kind} component="section" sx={cvTabStyles.section}>
                <Box sx={cvTabStyles.sectionHeader}>
                  <Typography variant="subtitle1" fontWeight={600}>
                    {t(KIND_TRANSLATION_KEYS[kind])}
                    <Typography
                      component="span"
                      variant="body2"
                      color="text.disabled"
                      ml={1}
                    >
                      {kindCVs.length}
                    </Typography>
                  </Typography>
                  <Tooltip
                    title={
                      atLimit
                        ? t("Dashboard.CVTab.atLimitTooltip", { limit })
                        : ""
                    }
                  >
                    <span>
                      <Button
                        size="small"
                        startIcon={<AddIcon />}
                        onClick={() => handleOpenCreate(kind)}
                        disabled={atLimit}
                      >
                        {t(ADD_LABEL_KEYS[kind])}
                      </Button>
                    </span>
                  </Tooltip>
                </Box>

                {kindCVs.length === 0 ? (
                  <Box sx={cvTabStyles.emptyBox}>
                    <DescriptionOutlinedIcon
                      sx={cvTabStyles.emptyStateIcon}
                    />
                    <Typography variant="body2" color="text.secondary">
                      {t(EMPTY_LABEL_KEYS[kind])}
                    </Typography>
                  </Box>
                ) : (
                  <Box sx={cvTabStyles.grid}>
                    {kindCVs.map((cv) => (
                      <CVCard
                        key={cv.id}
                        cv={cv}
                        onPreview={setPreviewingCV}
                        onEdit={handleOpenEdit}
                        onDelete={setDeletingCV}
                      />
                    ))}
                  </Box>
                )}
              </Box>
            );
          })}
        </Box>
      )}

      <CVFormModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        kind={editingCV?.kind ?? creatingKind}
        onSubmit={handleSubmit}
        onUpdate={handleUpdate}
        onReplaceFile={handleReplaceFile}
        editingCV={editingCV}
      />

      <CVPreviewDialog
        cv={previewingCV}
        onClose={() => setPreviewingCV(null)}
      />

      <DeleteCVDialog
        cv={deletingCV}
        onClose={() => setDeletingCV(null)}
        onConfirm={handleDelete}
      />
    </Box>
  );
};
