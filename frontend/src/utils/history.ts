import {
  type Application,
  APPLICATION_STATUSES,
  type ApplicationEvent,
  type ApplicationStatus,
  STATUS_TRAITS,
} from "@/types/application.types";

import { dateOnly, daysBetween, OPEN_STATUSES, todayString } from "./followUp";

// An application "responded" once it reached any of these at any point,
// "reached interview" once it reached one of the second list, and so on.
export const RESPONSE_STATUSES: ApplicationStatus[] = APPLICATION_STATUSES.filter(
  (status) => STATUS_TRAITS[status].responded,
);
export const INTERVIEW_STATUSES: ApplicationStatus[] =
  APPLICATION_STATUSES.filter((status) => STATUS_TRAITS[status].interview);
export const OFFER_STATUSES: ApplicationStatus[] = APPLICATION_STATUSES.filter(
  (status) => STATUS_TRAITS[status].offer,
);

export const DEFAULT_STALE_DAYS = 21;

export const zeroCounts = (): Record<ApplicationStatus, number> =>
  Object.fromEntries(
    APPLICATION_STATUSES.map((status) => [status, 0]),
  ) as Record<ApplicationStatus, number>;

// A deletion records the status the application had when it was removed, so it
// is not an entry time: it proves a status without dating the moment it was
// reached.
const isDeletion = (event: ApplicationEvent) => event.event_type === "deleted";

export interface IStatusEntry {
  applicationId: number;
  status: ApplicationStatus;
  at: string; // YYYY-MM-DD, the earliest day the history proves this status
}

const entryKey = (applicationId: number, status: ApplicationStatus) =>
  `${applicationId}:${status}`;

// Every (application, status) pair the data can prove, with the earliest day
// it is backed by. Applications that no longer exist are included: their
// events survive the delete, which is the whole point of the log.
export const reachedEntries = (
  applications: Application[],
  events: ApplicationEvent[],
): IStatusEntry[] => {
  const earliest = new Map<string, IStatusEntry>();

  const add = (
    applicationId: number,
    status: ApplicationStatus,
    at: string,
  ) => {
    const day = dateOnly(at);
    if (!day) return;
    const key = entryKey(applicationId, status);
    const existing = earliest.get(key);
    if (!existing || day < existing.at) {
      earliest.set(key, { applicationId, status, at: day });
    }
  };

  events.forEach((event) => {
    // A move proves the application was in `from_status` right before its
    // timestamp. Statuses reached before the log existed have no event of their
    // own, so this is the only evidence that the application ever had them.
    if (event.from_status) {
      add(event.application_id, event.from_status, event.created_at);
    }
    // The target of any event counts too, including the status an application
    // had when it was deleted: the row is gone, its outcome is not.
    add(event.application_id, event.to_status, event.created_at);
  });

  // A live application is proof of its current status even when no event was
  // written for it (data from before the history existed). updated_at is the
  // best guess for when it got there, date_applied when there is no update.
  applications.forEach((app) => {
    if (earliest.has(entryKey(app.id, app.status))) return;
    add(app.id, app.status, app.updated_at || app.date_applied);
  });

  return [...earliest.values()];
};

// Distinct applications per status inside the window. One application can
// count in more than one status (it may have been Interview before Rejected),
// but never twice in the same one.
export const countByStatus = (
  entries: IStatusEntry[],
  windowDays: number | null,
  today: string = todayString(),
): Record<ApplicationStatus, number> => {
  const counts = zeroCounts();

  entries.forEach((entry) => {
    if (windowDays !== null) {
      const age = daysBetween(entry.at, today);
      if (age < 0 || age > windowDays) return;
    }
    counts[entry.status] += 1;
  });

  return counts;
};

export interface IFunnel {
  applied: number;
  responded: number;
  interview: number;
  offer: number;
}

// Applications that ever reached each stage, including deleted ones.
export const computeFunnel = (
  applications: Application[],
  events: ApplicationEvent[],
): IFunnel => {
  const reached = new Map<number, Set<ApplicationStatus>>();
  reachedEntries(applications, events).forEach((entry) => {
    const set = reached.get(entry.applicationId) ?? new Set();
    set.add(entry.status);
    reached.set(entry.applicationId, set);
  });

  // An application that was deleted still counts as applied: it had at least
  // one event before the deletion event.
  const applicationIds = new Set<number>([
    ...applications.map((app) => app.id),
    ...events.map((event) => event.application_id),
  ]);

  const count = (statuses: ApplicationStatus[]) =>
    [...applicationIds].filter((id) =>
      statuses.some((status) => reached.get(id)?.has(status)),
    ).length;

  return {
    applied: applicationIds.size,
    responded: count(RESPONSE_STATUSES),
    interview: count(INTERVIEW_STATUSES),
    offer: count(OFFER_STATUSES),
  };
};

export interface IMonthBucket {
  month: string; // YYYY-MM
  total: number;
  counts: Record<ApplicationStatus, number>;
}

const monthKeys = (months: number, today: string): string[] => {
  const [year, month] = today.split("-").map(Number);
  return Array.from({ length: months }, (_, index) => {
    const date = new Date(
      Date.UTC(year, month - 1 - (months - 1 - index), 1),
    );
    return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(
      2,
      "0",
    )}`;
  });
};

// How many applications entered each status in each of the last months. A
// monthly bucket counts entries, so an application that was Interview in April
// and Rejected in May adds one to each. The same entry list as the by-status
// panel is used, so deleted applications are included.
export const computeStatusOverTime = (
  applications: Application[],
  events: ApplicationEvent[],
  months: number,
  today: string = todayString(),
): IMonthBucket[] => {
  const keys = monthKeys(months, today);
  const buckets = new Map<string, IMonthBucket>(
    keys.map((month) => [
      month,
      { month, total: 0, counts: zeroCounts() },
    ]),
  );

  reachedEntries(applications, events).forEach((entry) => {
    const bucket = buckets.get(entry.at.slice(0, 7));
    if (!bucket) return;
    bucket.counts[entry.status] += 1;
    bucket.total += 1;
  });

  return keys.map((month) => buckets.get(month)!);
};

export interface IStaleApplication {
  application: Application;
  days: number;
  enteredAt: string;
}

// Open applications sitting in their current stage for more than `staleDays`
// with no follow-up planned for today or later. The list is most stale first.
export const computeStaleApplications = (
  applications: Application[],
  events: ApplicationEvent[],
  today: string = todayString(),
  staleDays: number = DEFAULT_STALE_DAYS,
): IStaleApplication[] => {
  // The latest time each application entered its current status.
  const enteredAt = new Map<string, string>();
  events.forEach((event) => {
    if (isDeletion(event)) return;
    const day = dateOnly(event.created_at);
    if (!day) return;
    const key = entryKey(event.application_id, event.to_status);
    const existing = enteredAt.get(key);
    if (!existing || day > existing) enteredAt.set(key, day);
  });

  const stale = applications.flatMap((app) => {
    if (!OPEN_STATUSES.includes(app.status)) return [];

    const followUp = dateOnly(app.follow_up_date);
    if (followUp && followUp >= today) return [];

    const since =
      enteredAt.get(entryKey(app.id, app.status)) ||
      dateOnly(app.updated_at) ||
      dateOnly(app.date_applied);

    const days = daysBetween(since, today);
    if (days <= staleDays) return [];

    return [{ application: app, days, enteredAt: since }];
  });

  return stale.sort((a, b) => b.days - a.days);
};

export interface IRepeatCompany {
  name: string;
  count: number;
  interviews: number;
}

const normalizeCompany = (name: string) =>
  name.trim().replace(/\s+/g, " ").toLowerCase();

// Companies applied to more than once. Only live applications are available
// here: a deleted application keeps its outcome, not its company.
export const computeRepeatCompanies = (
  applications: Application[],
): IRepeatCompany[] => {
  const groups = new Map<string, Application[]>();
  applications.forEach((app) => {
    const key = normalizeCompany(app.company_name);
    if (!key) return;
    groups.set(key, [...(groups.get(key) ?? []), app]);
  });

  return [...groups.values()]
    .filter((group) => group.length >= 2)
    .map((group) => ({
      name: group[0].company_name.trim().replace(/\s+/g, " "),
      count: group.length,
      interviews: group.filter((app) =>
        INTERVIEW_STATUSES.includes(app.status),
      ).length,
    }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
};
