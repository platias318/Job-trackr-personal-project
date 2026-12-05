import type { Application, ApplicationStatus } from "@/types/application.types";
import type { CV } from "@/types/cv.types";

import {
  dateOnly,
  getDueFollowUps,
  OPEN_STATUSES,
  todayString,
} from "./followUp";

// We only know each application's CURRENT status (no history is stored), so
// "responded" and "reached interview" are based on where it stands today.
// An application rejected after an interview therefore counts as "responded"
// but not as "reached interview".
const RESPONDED: ApplicationStatus[] = [
  "Interview",
  "Technical Test",
  "Offer",
  "Accepted",
  "Rejected",
];
const REACHED_INTERVIEW: ApplicationStatus[] = [
  "Interview",
  "Technical Test",
  "Offer",
  "Accepted",
];

export interface IWeekBucket {
  weekStart: string; // YYYY-MM-DD (Monday)
  count: number;
}

export interface IStats {
  total: number;
  active: number;
  responded: number;
  reachedInterview: number;
  offers: number; // Offer + Accepted
  responseRate: number; // 0-100
  interviewRate: number; // 0-100
  followUpsDue: number;
  byStatus: Record<ApplicationStatus, number>;
  weekly: IWeekBucket[];
}

const DAY_MS = 86_400_000;

const toDayNumber = (dateString: string): number => {
  const [y, m, d] = dateString.split("-").map(Number);
  return Math.round(Date.UTC(y, m - 1, d) / DAY_MS);
};

const fromDayNumber = (day: number): string =>
  new Date(day * DAY_MS).toISOString().split("T")[0];

// Monday of the week containing the given date
const weekStartDay = (dateString: string): number => {
  const day = toDayNumber(dateString);
  const weekday = (new Date(day * DAY_MS).getUTCDay() + 6) % 7; // Mon=0
  return day - weekday;
};

const pct = (part: number, total: number) =>
  total === 0 ? 0 : Math.round((part / total) * 100);

export const WEEKS_SHOWN = 8;

export const computeStats = (
  applications: Application[],
  today: string = todayString(),
): IStats => {
  const total = applications.length;

  const byStatus = {
    Applied: 0,
    Interview: 0,
    "Technical Test": 0,
    Offer: 0,
    Accepted: 0,
    Rejected: 0,
    Ghosted: 0,
    Withdrawn: 0,
  } as Record<ApplicationStatus, number>;
  applications.forEach((a) => {
    byStatus[a.status] += 1;
  });

  const responded = applications.filter((a) =>
    RESPONDED.includes(a.status),
  ).length;
  const reachedInterview = applications.filter((a) =>
    REACHED_INTERVIEW.includes(a.status),
  ).length;

  const currentWeek = weekStartDay(today);
  const weekly: IWeekBucket[] = Array.from({ length: WEEKS_SHOWN }, (_, i) => ({
    weekStart: fromDayNumber(currentWeek - (WEEKS_SHOWN - 1 - i) * 7),
    count: 0,
  }));
  const firstWeek = currentWeek - (WEEKS_SHOWN - 1) * 7;
  applications.forEach((a) => {
    const date = dateOnly(a.date_applied);
    if (!date) return;
    const index = Math.floor((weekStartDay(date) - firstWeek) / 7);
    if (index >= 0 && index < WEEKS_SHOWN) weekly[index].count += 1;
  });

  return {
    total,
    active: applications.filter((a) => OPEN_STATUSES.includes(a.status)).length,
    responded,
    reachedInterview,
    offers: byStatus.Offer + byStatus.Accepted,
    responseRate: pct(responded, total),
    interviewRate: pct(reachedInterview, total),
    followUpsDue: getDueFollowUps(applications).length,
    byStatus,
    weekly,
  };
};

export interface ICvStats {
  cvId: number | null; // null = applications with no (or a since-deleted) CV
  sent: number;
  responded: number;
  reachedInterview: number;
  responseRate: number; // 0-100
  interviewRate: number; // 0-100
}

const buildCvStats = (
  cvId: number | null,
  applications: Application[],
): ICvStats => {
  const sent = applications.length;
  const responded = applications.filter((a) =>
    RESPONDED.includes(a.status),
  ).length;
  const reachedInterview = applications.filter((a) =>
    REACHED_INTERVIEW.includes(a.status),
  ).length;

  return {
    cvId,
    sent,
    responded,
    reachedInterview,
    responseRate: pct(responded, sent),
    interviewRate: pct(reachedInterview, sent),
  };
};

// One row per CV (in the order given, including CVs nothing was sent with),
// then a final "no CV linked" row if any application has none. Uses the same
// current-status definitions as computeStats.
export const computeCvStats = (
  applications: Application[],
  cvs: CV[],
): ICvStats[] => {
  const knownIds = new Set(cvs.map((cv) => cv.id));

  const rows = cvs.map((cv) =>
    buildCvStats(
      cv.id,
      applications.filter((a) => a.cv_id === cv.id),
    ),
  );

  const unlinked = applications.filter(
    (a) => a.cv_id === null || !knownIds.has(a.cv_id),
  );
  if (unlinked.length > 0) rows.push(buildCvStats(null, unlinked));

  return rows;
};
