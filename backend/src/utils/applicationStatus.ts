import {
  APPLICATION_STATUSES,
  type ApplicationStatus,
} from "../types/application.types.js";

// Narrows an unvalidated value (request body, stored JSON) to a status the
// backend knows about, so callers do not need `as ApplicationStatus` casts.
export const isApplicationStatus = (
  value: unknown,
): value is ApplicationStatus =>
  typeof value === "string" &&
  (APPLICATION_STATUSES as readonly string[]).includes(value);
