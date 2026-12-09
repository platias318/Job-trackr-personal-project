import { ApplicationStatus } from "./application.types.js";

// "created" is written when the application row is inserted, "status_changed"
// on a real move, and "deleted" when the user deletes the application. The
// deletion event is what lets a deleted application keep counting in the stats.
export type ApplicationEventType = "created" | "status_changed" | "deleted";

export interface ApplicationEvent {
  id: number;
  // No foreign key on purpose: the id must survive the application row.
  application_id: number;
  user_id: number;
  from_status: ApplicationStatus | null; // null for the creation event
  to_status: ApplicationStatus;
  event_type: ApplicationEventType;
  // True for rows backfilled from an application that predates the history.
  inferred: boolean;
  created_at: Date;
}
