import {
  APPLICATION_STATUSES,
  type ApplicationStatus,
  DEFAULT_VISIBLE_STATUSES,
  type StatusLayoutEntry,
} from "@/types/application.types";

// First-time default: the pre-expansion eight, in canonical order.
export const defaultStatusLayout = (): StatusLayoutEntry[] =>
  APPLICATION_STATUSES.map((status) => ({
    status,
    visible: DEFAULT_VISIBLE_STATUSES.includes(status),
  }));

export interface IStatusLayoutView {
  statusOrder: ApplicationStatus[];
  hiddenStatuses: Set<ApplicationStatus>;
}

// The status pickers show every status in the user's order but mark the ones
// the board is hiding. Without a layout (still loading) all statuses show.
export const statusLayoutView = (
  layout?: StatusLayoutEntry[],
): IStatusLayoutView => {
  if (!layout) {
    return {
      statusOrder: [...APPLICATION_STATUSES],
      hiddenStatuses: new Set(),
    };
  }

  return {
    statusOrder: layout.map((entry) => entry.status),
    hiddenStatuses: new Set(
      layout.filter((entry) => !entry.visible).map((entry) => entry.status),
    ),
  };
};
