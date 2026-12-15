import AddIcon from "@mui/icons-material/Add";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import WorkOutlineIcon from "@mui/icons-material/WorkOutline";
import {
  Alert,
  Box,
  Button,
  Skeleton,
  Tooltip,
  Typography,
} from "@mui/material";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "react-toastify";

import { useApplicationEvents } from "@/hooks/useApplicationEvents";
import { useApplications } from "@/hooks/useApplications";
import { useApplicationsView } from "@/hooks/useApplicationsView";
import { useAuth } from "@/hooks/useAuth";
import { useCVs } from "@/hooks/useCVs";
import { useStatusLayout } from "@/hooks/useStatusLayout";
import { useTourReady } from "@/hooks/useTour";
import {
  type Application,
  type ApplicationStatus,
  type CreateApplicationPayload,
  type JobDraft,
  STATUS_TRANSLATION_KEYS,
  type StatusLayoutEntry,
} from "@/types/application.types";
import {
  filterAndSortApplications,
  sortForView,
  type SortOption,
} from "@/utils/applicationList";
import { buildCvNameMap, resumesOf } from "@/utils/cv";
import {
  addDaysToDateString,
  DEFAULT_FOLLOW_UP_DAYS,
  todayString,
} from "@/utils/followUp";

import { ApplicationFilterBar } from "./ApplicationFilterBar";
import { ApplicationFormModal } from "./ApplicationFormModal";
import { ApplicationsTable } from "./ApplicationsTable";
import { applicationsTabStyles } from "./ApplicationTab.styles";
import { ApplicationToolbar } from "./ApplicationToolbar";
import { AttentionPrompt } from "./AttentionPrompt";
import { DeleteApplicationDialog } from "./DeleteApplicationDialog";
import { FollowUpAlert } from "./FollowUpAlert";
import { KanbanBoard } from "./KanbanBoard";
import { PasteJobBar } from "./PasteJobBar";
import { StatusCleanupDialog } from "./StatusCleanupDialog";
import { StatusColumnsDialog } from "./StatusColumnsDialog";

// Moving into one of these statuses can end the search, so once the move has
// been saved we offer to remove the row as well. The outcome stays in history
// because the status change was recorded before the prompt appears.
const isCleanupStatus = (status: ApplicationStatus) =>
  status === "Rejected" || status === "Declined";

export const ApplicationsTab = () => {
  const { t } = useTranslation();
  const { user } = useAuth();

  const [activeFilter, setActiveFilter] = useState<ApplicationStatus | "All">(
    "All",
  );
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<SortOption>("newest");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingApp, setEditingApp] = useState<Application | null>(null);
  const [deletingApp, setDeletingApp] = useState<Application | null>(null);
  const [deleteOfferApp, setDeleteOfferApp] = useState<Application | null>(
    null,
  );
  const [draft, setDraft] = useState<JobDraft | null>(null);
  const [columnsOpen, setColumnsOpen] = useState(false);
  const { view, setView } = useApplicationsView();

  const {
    layout,
    visibleStatuses,
    hiddenStatuses,
    save: saveStatusLayout,
  } = useStatusLayout();

  const {
    applications,
    loading,
    error,
    create,
    update,
    remove,
    moveToStatus,
    atLimit,
    limit,
  } = useApplications();

  const { events, loading: eventsLoading } = useApplicationEvents();

  const { cvs } = useCVs();
  // Applications only ever link resumes; cover letters and reference letters
  // exist only in the My Documents tab.
  const resumes = useMemo(() => resumesOf(cvs), [cvs]);
  const cvNameById = useMemo(() => buildCvNameMap(resumes), [resumes]);

  // Tells the tour it can start pointing at things: skeletons are gone.
  useTourReady(!loading);

  const handleEdit = (app: Application) => {
    setEditingApp(app);
    setDraft(null);
    setModalOpen(true);
  };

  const handleSubmit = async (payload: CreateApplicationPayload) => {
    if (editingApp) {
      const updated = await update(editingApp.id, payload);
      toast.success(t("Toasts.applicationUpdated"));
      if (
        editingApp.status !== updated.status &&
        isCleanupStatus(updated.status)
      ) {
        setDeleteOfferApp(updated);
      }
    } else {
      await create(payload);
      toast.success(t("Toasts.applicationCreated"));
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await remove(id);
      toast.success(t("Toasts.applicationDeleted"));
    } catch {
      toast.error(t("Toasts.applicationDeleteFailed"));
    }
  };

  const handleCleanupDelete = async (id: number) => {
    try {
      await remove(id);
      toast.success(t("Toasts.applicationDeleted"));
      setDeleteOfferApp(null);
    } catch {
      toast.error(t("Toasts.applicationDeleteFailed"));
    }
  };

  const handleMove = async (id: number, status: ApplicationStatus) => {
    try {
      const moved = await moveToStatus(id, status);
      if (!moved) return false;
      if (isCleanupStatus(moved.status)) {
        setDeleteOfferApp(moved);
      }
      return true;
    } catch {
      toast.error(t("Toasts.applicationMoveFailed"));
      return false;
    }
  };

  const handleAttentionMoveToGhosted = async (app: Application) => {
    try {
      const moved = await moveToStatus(app.id, "Ghosted");
      if (!moved) throw new Error("Failed to move application");
      if (isCleanupStatus(moved.status)) {
        setDeleteOfferApp(moved);
      }
    } catch (error) {
      toast.error(t("Toasts.applicationMoveFailed"));
      throw error;
    }
  };

  const handleAttentionFollowUp = async (app: Application) => {
    try {
      // Only the follow-up date changes: the status and its history stay put.
      await update(app.id, {
        follow_up_date: addDaysToDateString(
          todayString(),
          DEFAULT_FOLLOW_UP_DAYS,
        ),
      });
      toast.success(t("Toasts.applicationUpdated"));
    } catch (error) {
      toast.error(t("Toasts.applicationUpdateFailed"));
      throw error;
    }
  };

  const handleAttentionEdit = (app: Application) => {
    handleEdit(app);
  };

  const handleAttentionDelete = async (app: Application) => {
    try {
      await remove(app.id);
      toast.success(t("Toasts.applicationDeleted"));
    } catch (error) {
      toast.error(t("Toasts.applicationDeleteFailed"));
      throw error;
    }
  };

  // Unticked statuses leave the table too, so a hidden chip can never stay
  // selected: filtering falls back to "All" while its status is hidden.
  const tableFilter =
    activeFilter === "All" || visibleStatuses.includes(activeFilter)
      ? activeFilter
      : "All";

  const visibleApps = useMemo(
    () => applications.filter((app) => visibleStatuses.includes(app.status)),
    [applications, visibleStatuses],
  );
  const hiddenAppCount = applications.length - visibleApps.length;

  const handleSaveColumns = async (next: StatusLayoutEntry[]) => {
    try {
      await saveStatusLayout(next);
    } catch (error) {
      toast.error(t("Toasts.statusLayoutFailed"));
      // Rethrow so the dialog stays open with the user's edits intact.
      throw error;
    }
  };

  const effectiveSort = sortForView(sort, view);

  const visibleApplications = filterAndSortApplications(visibleApps, {
    status: view === "board" ? "All" : tableFilter,
    query,
    sort: effectiveSort,
  });

  const hasLoadedApplications = !loading && applications.length > 0;
  const isTableView = view === "table";

  const noResultsMessage =
    query.trim() || activeFilter === "All"
      ? t("Dashboard.ApplicationsTab.noApplicationsMatch")
      : `${t("Dashboard.ApplicationsTab.noApplicationsWithStatus")} "${t(
          `Dashboard.ApplicationsTab.${STATUS_TRANSLATION_KEYS[activeFilter]}`,
        )}"`;

  return (
    <Box>
      <Box sx={applicationsTabStyles.header}>
        <Box>
          <Typography variant="h6" fontWeight={600}>
            {t("Dashboard.ApplicationsTab.myApplications")}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {applications.length} / {limit}{" "}
            {t("Dashboard.ApplicationsTab.totalApplications")}
          </Typography>
        </Box>
        <Tooltip
          title={
            atLimit
              ? t("Dashboard.ApplicationsTab.atLimitTooltip", { limit })
              : ""
          }
        >
          <span data-tour="tour-add-application">
            <Button
              variant="contained"
              startIcon={<AddIcon />}
              disabled={atLimit}
              onClick={() => {
                setEditingApp(null);
                setDraft(null);
                setModalOpen(true);
              }}
            >
              {t("Dashboard.ApplicationsTab.addApplication")}
            </Button>
          </span>
        </Tooltip>
      </Box>

      {atLimit && (
        <Alert severity="warning" sx={{ mb: 2 }}>
          {t("Dashboard.ApplicationsTab.atLimitWarning", { limit })}
        </Alert>
      )}

      <FollowUpAlert applications={applications} onSelect={handleEdit} />

      <PasteJobBar
        disabled={atLimit}
        onParsed={(parsed) => {
          setEditingApp(null);
          setDraft(parsed);
          setModalOpen(true);
        }}
      />

      <ApplicationToolbar
        query={query}
        sort={effectiveSort}
        view={view}
        onQueryChange={setQuery}
        onSortChange={setSort}
        onViewChange={setView}
      />

      <Box sx={applicationsTabStyles.hiddenNotice} data-tour="tour-columns">
        <Typography variant="caption" color="text.secondary">
          {hiddenStatuses.length > 0
            ? t("Dashboard.ApplicationsTab.hiddenStatusesNotice", {
                statuses: hiddenStatuses.length,
                applications: hiddenAppCount,
              })
            : t("Dashboard.ApplicationsTab.hiddenStatusesNone")}
        </Typography>
        <Button
          size="small"
          startIcon={<EditOutlinedIcon fontSize="small" />}
          onClick={() => setColumnsOpen(true)}
        >
          {t("Dashboard.ApplicationsTab.editColumns")}
        </Button>
      </Box>

      {isTableView && (
        <ApplicationFilterBar
          activeFilter={tableFilter}
          applications={visibleApps}
          statuses={visibleStatuses}
          onChange={setActiveFilter}
        />
      )}

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {t(error)}
        </Alert>
      )}

      {loading && (
        <Box sx={applicationsTabStyles.skeletonStack}>
          <Skeleton variant="rounded" height={52} />
          <Skeleton variant="rounded" height={52} />
          <Skeleton variant="rounded" height={52} />
          <Skeleton variant="rounded" height={52} />
        </Box>
      )}

      {!loading && applications.length === 0 && (
        <Box sx={applicationsTabStyles.emptyBox}>
          <WorkOutlineIcon sx={applicationsTabStyles.emptyStateIcon} />
          <Typography color="text.secondary">
            {t("Dashboard.ApplicationsTab.noApplicationsYet")}
          </Typography>
          <Typography variant="body2" color="text.disabled">
            {t("Dashboard.ApplicationsTab.addFirstApplication")}
          </Typography>
        </Box>
      )}

      {hasLoadedApplications && isTableView && (
        <ApplicationsTable
          applications={visibleApplications}
          cvNameById={cvNameById}
          onEdit={handleEdit}
          onDelete={setDeletingApp}
        />
      )}

      {hasLoadedApplications &&
        isTableView &&
        visibleApplications.length === 0 && (
          <Box sx={applicationsTabStyles.noResultsBox}>
            <Typography color="text.secondary">{noResultsMessage}</Typography>
          </Box>
        )}

      {hasLoadedApplications &&
        view === "board" &&
        (visibleApplications.length === 0 ? (
          <Box sx={applicationsTabStyles.noResultsBox}>
            <Typography color="text.secondary">
              {t("Dashboard.ApplicationsTab.noApplicationsMatch")}
            </Typography>
          </Box>
        ) : (
          <KanbanBoard
            applications={visibleApplications}
            statusLayout={layout}
            onEdit={handleEdit}
            onMove={handleMove}
            onDelete={setDeletingApp}
          />
        ))}

      <ApplicationFormModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSubmit={handleSubmit}
        editingApplication={editingApp}
        draft={draft}
        cvs={resumes}
        statusLayout={layout}
      />

      <StatusColumnsDialog
        open={columnsOpen}
        layout={layout}
        onClose={() => setColumnsOpen(false)}
        onSave={handleSaveColumns}
      />

      <DeleteApplicationDialog
        app={deletingApp}
        onClose={() => setDeletingApp(null)}
        onConfirm={handleDelete}
      />

      <StatusCleanupDialog
        app={deleteOfferApp}
        onKeep={() => setDeleteOfferApp(null)}
        onDelete={handleCleanupDelete}
      />

      {!loading && !eventsLoading && user && (
        <AttentionPrompt
          userId={user.id}
          applications={applications}
          events={events}
          onMoveToGhosted={handleAttentionMoveToGhosted}
          onFollowUp={handleAttentionFollowUp}
          onEdit={handleAttentionEdit}
          onDelete={handleAttentionDelete}
        />
      )}
    </Box>
  );
};
