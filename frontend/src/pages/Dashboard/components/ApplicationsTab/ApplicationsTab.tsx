import AddIcon from "@mui/icons-material/Add";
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

import { useApplications } from "@/hooks/useApplications";
import { useApplicationsView } from "@/hooks/useApplicationsView";
import { useCVs } from "@/hooks/useCVs";
import {
  type Application,
  type ApplicationStatus,
  type CreateApplicationPayload,
  type JobDraft,
  STATUS_TRANSLATION_KEYS,
} from "@/types/application.types";
import {
  filterAndSortApplications,
  sortForView,
  type SortOption,
} from "@/utils/applicationList";
import { buildCvNameMap } from "@/utils/cv";

import { ApplicationFilterBar } from "./ApplicationFilterBar";
import { ApplicationFormModal } from "./ApplicationFormModal";
import { ApplicationsTable } from "./ApplicationsTable";
import { applicationsTabStyles } from "./ApplicationTab.styles";
import { ApplicationToolbar } from "./ApplicationToolbar";
import { DeleteApplicationDialog } from "./DeleteApplicationDialog";
import { FollowUpAlert } from "./FollowUpAlert";
import { KanbanBoard } from "./KanbanBoard";
import { PasteJobBar } from "./PasteJobBar";

export const ApplicationsTab = () => {
  const { t } = useTranslation();

  const [activeFilter, setActiveFilter] = useState<ApplicationStatus | "All">(
    "All",
  );
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<SortOption>("newest");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingApp, setEditingApp] = useState<Application | null>(null);
  const [deletingApp, setDeletingApp] = useState<Application | null>(null);
  const [draft, setDraft] = useState<JobDraft | null>(null);
  const { view, setView } = useApplicationsView();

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

  const { cvs } = useCVs();
  const cvNameById = useMemo(() => buildCvNameMap(cvs), [cvs]);

  const handleEdit = (app: Application) => {
    setEditingApp(app);
    setDraft(null);
    setModalOpen(true);
  };

  const handleSubmit = async (payload: CreateApplicationPayload) => {
    if (editingApp) {
      await update(editingApp.id, payload);
      toast.success(t("Toasts.applicationUpdated"));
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

  const handleMove = async (id: number, status: ApplicationStatus) => {
    try {
      await moveToStatus(id, status);
    } catch {
      toast.error(t("Toasts.applicationMoveFailed"));
    }
  };

  const effectiveSort = sortForView(sort, view);

  const visibleApplications = filterAndSortApplications(applications, {
    status: view === "board" ? "All" : activeFilter,
    query,
    sort: effectiveSort,
  });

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
          <span>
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

      {view === "table" && (
        <ApplicationFilterBar
          activeFilter={activeFilter}
          applications={applications}
          onChange={setActiveFilter}
        />
      )}

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      {loading && (
        <Box sx={applicationsTabStyles.skeletonStack}>
          {[...Array(4)].map((_, i) => (
            <Skeleton key={i} variant="rounded" height={52} />
          ))}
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

      {!loading && applications.length > 0 && view === "table" && (
        <ApplicationsTable
          applications={visibleApplications}
          cvNameById={cvNameById}
          onEdit={handleEdit}
          onDelete={setDeletingApp}
        />
      )}

      {!loading &&
        applications.length > 0 &&
        view === "table" &&
        visibleApplications.length === 0 && (
          <Box sx={applicationsTabStyles.noResultsBox}>
            <Typography color="text.secondary">
              {query.trim() || activeFilter === "All"
                ? t("Dashboard.ApplicationsTab.noApplicationsMatch")
                : `${t("Dashboard.ApplicationsTab.noApplicationsWithStatus")} "${t(
                    `Dashboard.ApplicationsTab.${STATUS_TRANSLATION_KEYS[activeFilter]}`,
                  )}"`}
            </Typography>
          </Box>
        )}

      {!loading &&
        applications.length > 0 &&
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
        cvs={cvs}
      />

      <DeleteApplicationDialog
        app={deletingApp}
        onClose={() => setDeletingApp(null)}
        onConfirm={handleDelete}
      />
    </Box>
  );
};
