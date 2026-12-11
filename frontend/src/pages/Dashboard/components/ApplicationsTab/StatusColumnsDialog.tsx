import {
  closestCenter,
  DndContext,
  type DragEndEvent,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import DragIndicatorIcon from "@mui/icons-material/DragIndicator";
import KeyboardArrowDownIcon from "@mui/icons-material/KeyboardArrowDown";
import KeyboardArrowUpIcon from "@mui/icons-material/KeyboardArrowUp";
import type { SxProps, Theme } from "@mui/material";
import {
  Alert,
  Box,
  Button,
  Checkbox,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  Typography,
  useMediaQuery,
  useTheme,
} from "@mui/material";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";

import {
  STATUS_META,
  STATUS_TRANSLATION_KEYS,
  type StatusLayoutEntry,
} from "@/types/application.types";
import { defaultStatusLayout } from "@/utils/statusLayout";

import { statusColumnsDialogStyles } from "./StatusColumnsDialog.styles";

interface IRowProps {
  entry: StatusLayoutEntry;
  index: number;
  count: number;
  isLastVisible: boolean;
  onToggle: (status: StatusLayoutEntry["status"]) => void;
  onMove: (from: number, to: number) => void;
}

const SortableRow = ({
  entry,
  index,
  count,
  isLastVisible,
  onToggle,
  onMove,
}: IRowProps) => {
  const { t } = useTranslation();
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id: entry.status });
  const transformStyle = CSS.Transform.toString(transform);

  const label = t(
    `Dashboard.ApplicationsTab.${STATUS_TRANSLATION_KEYS[entry.status]}`,
  );

  return (
    <Box
      ref={setNodeRef}
      sx={
        {
          ...statusColumnsDialogStyles.row,
          ...(entry.visible ? {} : statusColumnsDialogStyles.rowHidden),
          ...(isDragging ? statusColumnsDialogStyles.rowDragging : {}),
          ...(transformStyle ? { transform: transformStyle } : {}),
          ...(transition ? { transition } : {}),
        } as SxProps<Theme>
      }
    >
      <Checkbox
        size="small"
        checked={entry.visible}
        onChange={() => onToggle(entry.status)}
        // The board must always keep at least one column.
        disabled={entry.visible && isLastVisible}
        inputProps={{ "aria-label": label }}
      />
      <Box
        {...attributes}
        {...listeners}
        sx={statusColumnsDialogStyles.dragHandle}
        aria-label={t("Dashboard.ApplicationsTab.moveStatus", { status: label })}
      >
        <DragIndicatorIcon fontSize="small" />
      </Box>
      <Typography
        sx={
          {
            ...statusColumnsDialogStyles.label,
            ...(entry.visible ? {} : statusColumnsDialogStyles.hiddenLabel),
          } as SxProps<Theme>
        }
      >
        {STATUS_META[entry.status].emoji} {label}
      </Typography>
      <Box sx={statusColumnsDialogStyles.moveButtons}>
        <IconButton
          size="small"
          disabled={index === 0}
          onClick={() => onMove(index, index - 1)}
          aria-label={t("Dashboard.ApplicationsTab.moveStatusUp", { status: label })}
        >
          <KeyboardArrowUpIcon fontSize="small" />
        </IconButton>
        <IconButton
          size="small"
          disabled={index === count - 1}
          onClick={() => onMove(index, index + 1)}
          aria-label={t("Dashboard.ApplicationsTab.moveStatusDown", {
            status: label,
          })}
        >
          <KeyboardArrowDownIcon fontSize="small" />
        </IconButton>
      </Box>
    </Box>
  );
};

interface IProps {
  open: boolean;
  layout: StatusLayoutEntry[];
  onClose: () => void;
  onSave: (layout: StatusLayoutEntry[]) => Promise<void>;
}

export const StatusColumnsDialog = ({
  open,
  layout,
  onClose,
  onSave,
}: IProps) => {
  const { t } = useTranslation();
  const theme = useTheme();
  const fullScreen = useMediaQuery(theme.breakpoints.down("sm"));

  const [draft, setDraft] = useState<StatusLayoutEntry[]>(layout);
  const [saving, setSaving] = useState(false);

  // Editing is local until Save, so Cancel and a failed request both leave the
  // stored layout untouched.
  useEffect(() => {
    if (open) {
      setDraft(layout);
      setSaving(false);
    }
  }, [open, layout]);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  const visibleCount = draft.filter((entry) => entry.visible).length;

  const toggle = (status: StatusLayoutEntry["status"]) =>
    setDraft((prev) =>
      prev.map((entry) =>
        entry.status === status ? { ...entry, visible: !entry.visible } : entry,
      ),
    );

  const move = (from: number, to: number) =>
    setDraft((prev) => arrayMove(prev, from, to));

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const from = draft.findIndex((entry) => entry.status === active.id);
    const to = draft.findIndex((entry) => entry.status === over.id);
    if (from >= 0 && to >= 0) move(from, to);
  };

  const handleSave = async () => {
    if (visibleCount === 0) return;

    setSaving(true);
    try {
      await onSave(draft);
      onClose();
    } catch {
      // The caller shows the toast; keep the dialog open with the edits intact.
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog
      open={open}
      onClose={saving ? undefined : onClose}
      fullWidth
      maxWidth="xs"
      fullScreen={fullScreen}
    >
      <DialogTitle>{t("Dashboard.ApplicationsTab.columnsTitle")}</DialogTitle>
      <DialogContent>
        <Typography
          variant="caption"
          color="text.secondary"
          sx={statusColumnsDialogStyles.hint}
        >
          {t("Dashboard.ApplicationsTab.columnsHint")}
        </Typography>

        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={handleDragEnd}
        >
          <SortableContext
            items={draft.map((entry) => entry.status)}
            strategy={verticalListSortingStrategy}
          >
            <Box sx={statusColumnsDialogStyles.list}>
              {draft.map((entry, index) => (
                <SortableRow
                  key={entry.status}
                  entry={entry}
                  index={index}
                  count={draft.length}
                  isLastVisible={visibleCount === 1 && entry.visible}
                  onToggle={toggle}
                  onMove={move}
                />
              ))}
            </Box>
          </SortableContext>
        </DndContext>

        {visibleCount === 0 && (
          <Alert severity="warning" sx={statusColumnsDialogStyles.error}>
            {t("Dashboard.ApplicationsTab.atLeastOneStatus")}
          </Alert>
        )}
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2, justifyContent: "space-between" }}>
        <Button onClick={() => setDraft(defaultStatusLayout())} disabled={saving}>
          {t("Dashboard.ApplicationsTab.resetToDefault")}
        </Button>
        <Box>
          <Button onClick={onClose} disabled={saving}>
            {t("Dashboard.ApplicationsTab.cancel")}
          </Button>
          <Button
            variant="contained"
            onClick={handleSave}
            disabled={saving || visibleCount === 0}
            startIcon={saving ? <CircularProgress size={16} /> : null}
          >
            {t("Dashboard.ApplicationsTab.save")}
          </Button>
        </Box>
      </DialogActions>
    </Dialog>
  );
};
