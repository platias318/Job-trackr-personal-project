import {
  APPLICATION_STATUSES,
  type ApplicationStatus,
} from "../types/application.types.js";
import { isApplicationStatus } from "./applicationStatus.js";

// A PATCH body is only accepted when every entry names a real status and at
// least one column stays visible. Missing statuses are filled in by
// mergeStatusLayout, so partial layouts are still safe.
export const validateStatusLayout = (value: unknown): string | null => {
  if (!Array.isArray(value)) return "Invalid status layout";
  if (value.length > APPLICATION_STATUSES.length) return "Invalid status layout";

  const seen = new Set<ApplicationStatus>();
  let visible = 0;

  for (const raw of value) {
    if (!raw || typeof raw !== "object") return "Invalid status layout";
    const { status, visible: isVisible } = raw as {
      status?: unknown;
      visible?: unknown;
    };

    if (!isApplicationStatus(status)) {
      return "Invalid status";
    }
    if (typeof isVisible !== "boolean") return "Invalid status layout";
    if (seen.has(status)) return "Duplicate status";

    seen.add(status);
    if (isVisible) visible += 1;
  }

  if (visible === 0) return "At least one status must be visible";

  return null;
};
