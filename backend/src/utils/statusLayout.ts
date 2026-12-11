import {
  APPLICATION_STATUSES,
  type ApplicationStatus,
  DEFAULT_VISIBLE_STATUSES,
  type StatusLayoutEntry,
} from "../types/application.types.js";

export const defaultStatusLayout = (): StatusLayoutEntry[] =>
  APPLICATION_STATUSES.map((status) => ({
    status,
    visible: DEFAULT_VISIBLE_STATUSES.includes(status),
  }));

// Drops entries whose status no longer exists, appends statuses that are new
// to the code with visible: false, and removes duplicates. Anything that is not
// a usable array falls back to the default layout.
export const mergeStatusLayout = (stored: unknown): StatusLayoutEntry[] => {
  const fallback = defaultStatusLayout();
  if (!Array.isArray(stored)) return fallback;

  const seen = new Set<ApplicationStatus>();
  const merged: StatusLayoutEntry[] = [];

  for (const raw of stored) {
    if (!raw || typeof raw !== "object") continue;
    const { status, visible } = raw as { status?: unknown; visible?: unknown };
    if (
      typeof status !== "string" ||
      !(APPLICATION_STATUSES as readonly string[]).includes(status) ||
      typeof visible !== "boolean" ||
      seen.has(status as ApplicationStatus)
    ) {
      continue;
    }
    seen.add(status as ApplicationStatus);
    merged.push({ status: status as ApplicationStatus, visible });
  }

  for (const status of APPLICATION_STATUSES) {
    if (!seen.has(status)) merged.push({ status, visible: false });
  }

  // A layout that hides every column cannot render a board.
  if (!merged.some((entry) => entry.visible)) return fallback;

  return merged;
};
