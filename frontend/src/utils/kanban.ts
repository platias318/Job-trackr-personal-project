import {
  type Application,
  APPLICATION_STATUSES,
  type ApplicationStatus,
} from "@/types/application.types";

export type ApplicationGroups = Record<ApplicationStatus, Application[]>;

// Pixels the pointer must travel before a press on a card becomes a drag.
// Also used to tell "click to edit" apart from "this was a drag".
export const DRAG_ACTIVATION_DISTANCE = 5;

export const isApplicationStatus = (
  value: string | number,
): value is ApplicationStatus =>
  typeof value === "string" &&
  (APPLICATION_STATUSES as readonly string[]).includes(value);

// One bucket per status, in APPLICATION_STATUSES order, preserving the
// incoming order inside each bucket (search + sort already ran upstream).
export const groupByStatus = (
  applications: Application[],
): ApplicationGroups => {
  const groups = Object.fromEntries(
    APPLICATION_STATUSES.map((status) => [status, [] as Application[]]),
  ) as ApplicationGroups;

  for (const app of applications) {
    groups[app.status].push(app);
  }

  return groups;
};

export interface DropTarget {
  id: number;
  status: ApplicationStatus;
}

// A drop can land on a column (id = status) or on a card (id = application id).
// Returns null when nothing would change, so the caller skips the request.
export const resolveDrop = (
  activeId: string | number,
  overId: string | number | null,
  applications: Application[],
): DropTarget | null => {
  const active = applications.find((app) => app.id === activeId);
  if (!active || overId === null) return null;

  const status = isApplicationStatus(overId)
    ? overId
    : applications.find((app) => app.id === overId)?.status;

  if (!status || status === active.status) return null;

  return { id: active.id, status };
};
