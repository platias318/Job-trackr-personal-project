import InsightsOutlinedIcon from "@mui/icons-material/InsightsOutlined";
import {
  Alert,
  Box,
  MenuItem,
  Select,
  Skeleton,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from "@mui/material";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { useApplicationEvents } from "@/hooks/useApplicationEvents";
import { useApplications } from "@/hooks/useApplications";
import { useCVs } from "@/hooks/useCVs";
import {
  APPLICATION_STATUSES,
  STATUS_META,
  STATUS_TRANSLATION_KEYS,
} from "@/types/application.types";
import { resumesOf } from "@/utils/cv";
import { todayString } from "@/utils/followUp";
import {
  computeFunnel,
  computeRepeatCompanies,
  computeStaleApplications,
  computeStatusOverTime,
  countByStatus,
  reachedEntries,
} from "@/utils/history";
import { computeCvStats, computeStats } from "@/utils/stats";

import { CvPerformancePanel } from "./CvPerformancePanel";
import { FunnelPanel } from "./FunnelPanel";
import { RepeatCompaniesPanel } from "./RepeatCompaniesPanel";
import { StalePanel } from "./StalePanel";
import { statsTabStyles } from "./StatsTab.styles";
import { StatusOverTimePanel } from "./StatusOverTimePanel";

type StatsMode = "now" | "reached";

const MONTHS_SHOWN = 6;

const WINDOWS: { value: number | "all"; labelKey: string }[] = [
  { value: 30, labelKey: "window30" },
  { value: 90, labelKey: "window90" },
  { value: 365, labelKey: "window12m" },
  { value: "all", labelKey: "windowAll" },
];

interface IKpiProps {
  label: string;
  value: string | number;
  hint?: string;
}

const Kpi = ({ label, value, hint }: IKpiProps) => (
  <Box sx={statsTabStyles.kpiCard}>
    <Typography variant="body2" color="text.secondary">
      {label}
    </Typography>
    <Typography sx={statsTabStyles.kpiValue}>{value}</Typography>
    {hint && (
      <Typography variant="caption" color="text.disabled">
        {hint}
      </Typography>
    )}
  </Box>
);

export const StatsTab = () => {
  const { t } = useTranslation();

  const { applications, loading, error } = useApplications();
  const { cvs } = useCVs();
  // CV performance compares resumes only: cover letters and reference letters
  // are never linked to an application.
  const resumes = resumesOf(cvs);
  const { events, loading: eventsLoading } = useApplicationEvents();

  const [mode, setMode] = useState<StatsMode>("reached");
  const [windowDays, setWindowDays] = useState<number | "all">(90);

  if (loading || eventsLoading) {
    return <Skeleton variant="rounded" height={320} />;
  }

  if (error) {
    return <Alert severity="error">{t(error)}</Alert>;
  }

  if (applications.length === 0 && events.length === 0) {
    return (
      <Box sx={statsTabStyles.emptyBox}>
        <InsightsOutlinedIcon
          sx={{ fontSize: 48, color: "text.disabled", mb: 1 }}
        />
        <Typography color="text.secondary">
          {t("Dashboard.stats.noData")}
        </Typography>
      </Box>
    );
  }

  const today = todayString();
  const stats = computeStats(applications, today);
  const cvStats = computeCvStats(applications, resumes);
  const entries = reachedEntries(applications, events);
  const byStatus =
    mode === "now"
      ? stats.byStatus
      : countByStatus(
          entries,
          windowDays === "all" ? null : windowDays,
          today,
        );
  const maxStatus = Math.max(...Object.values(byStatus), 1);

  const funnel = computeFunnel(applications, events);
  const months = computeStatusOverTime(applications, events, MONTHS_SHOWN, today);
  const stale = computeStaleApplications(applications, events, today);
  const repeated = computeRepeatCompanies(applications);

  return (
    <Box>
      <Box sx={statsTabStyles.kpiGrid}>
        <Kpi label={t("Dashboard.stats.total")} value={stats.total} />
        <Kpi
          label={t("Dashboard.stats.active")}
          value={stats.active}
          hint={t("Dashboard.stats.activeHint")}
        />
        <Kpi
          label={t("Dashboard.stats.responseRate")}
          value={`${stats.responseRate}%`}
          hint={t("Dashboard.stats.responseRateHint")}
        />
        <Kpi
          label={t("Dashboard.stats.interviewRate")}
          value={`${stats.interviewRate}%`}
          hint={t("Dashboard.stats.interviewRateHint")}
        />
      </Box>

      <Box sx={statsTabStyles.panelGrid}>
        <Box sx={statsTabStyles.panel}>
          <Box sx={statsTabStyles.panelHeader}>
            <Typography variant="subtitle1" fontWeight={700}>
              {t("Dashboard.stats.byStatus")}
            </Typography>
            <Box sx={statsTabStyles.panelControls}>
              <ToggleButtonGroup
                exclusive
                size="small"
                value={mode}
                onChange={(_, next: StatsMode | null) => {
                  if (next) setMode(next);
                }}
                aria-label={t("Dashboard.stats.modeAria")}
                sx={statsTabStyles.modeToggle}
              >
                <ToggleButton value="now">
                  {t("Dashboard.stats.modeNow")}
                </ToggleButton>
                <ToggleButton value="reached">
                  {t("Dashboard.stats.modeReached")}
                </ToggleButton>
              </ToggleButtonGroup>
              {mode === "reached" && (
                <Select
                  size="small"
                  value={windowDays}
                  onChange={(event) =>
                    setWindowDays(event.target.value as number | "all")
                  }
                  inputProps={{ "aria-label": t("Dashboard.stats.windowAria") }}
                  sx={statsTabStyles.windowSelect}
                >
                  {WINDOWS.map(({ value, labelKey }) => (
                    <MenuItem key={value} value={value}>
                      {t(`Dashboard.stats.${labelKey}`)}
                    </MenuItem>
                  ))}
                </Select>
              )}
            </Box>
          </Box>
          <Typography variant="caption" color="text.secondary" display="block" mb={2}>
            {mode === "now"
              ? t("Dashboard.stats.nowHint")
              : t("Dashboard.stats.reachedHint")}
          </Typography>
          <Box sx={statsTabStyles.barList}>
            {APPLICATION_STATUSES.map((status) => {
              const count = byStatus[status];
              const label = t(
                `Dashboard.ApplicationsTab.${STATUS_TRANSLATION_KEYS[status]}`,
              );
              return (
                <Box key={status} sx={statsTabStyles.barRow}>
                  <Typography sx={statsTabStyles.barLabel}>
                    {STATUS_META[status].emoji} {label}
                  </Typography>
                  <Box
                    sx={statsTabStyles.barTrack}
                    role="img"
                    aria-label={`${label}: ${count}`}
                  >
                    <Box
                      sx={{
                        ...statsTabStyles.barFill,
                        width: `${(count / maxStatus) * 100}%`,
                        backgroundColor: STATUS_META[status].color,
                      }}
                    />
                  </Box>
                  <Typography sx={statsTabStyles.barCount}>{count}</Typography>
                </Box>
              );
            })}
          </Box>
        </Box>

        <StatusOverTimePanel buckets={months} />

        <FunnelPanel funnel={funnel} />

        <StalePanel rows={stale} />

        {repeated.length > 0 && <RepeatCompaniesPanel rows={repeated} />}

        {resumes.length > 0 && <CvPerformancePanel rows={cvStats} cvs={resumes} />}
      </Box>

      <Typography
        variant="caption"
        color="text.disabled"
        display="block"
        mt={2}
      >
        {t("Dashboard.stats.note")}
      </Typography>
    </Box>
  );
};
