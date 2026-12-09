import { PoolClient } from "pg";

import { pool } from "../config/db.js";
import { ApplicationStatus } from "../types/application.types.js";
import {
  ApplicationEvent,
  ApplicationEventType,
} from "../types/applicationEvent.types.js";

// Runs on the caller's client so the event is committed (or rolled back)
// together with the application change that caused it.
export const recordStatusEvent = async (
  client: PoolClient,
  applicationId: number,
  userId: number,
  fromStatus: ApplicationStatus | null,
  toStatus: ApplicationStatus,
  eventType: ApplicationEventType = "status_changed",
): Promise<void> => {
  await client.query(
    `INSERT INTO application_events (application_id, user_id, from_status, to_status, event_type)
     VALUES ($1, $2, $3, $4, $5)`,
    [applicationId, userId, fromStatus, toStatus, eventType],
  );
};

// Oldest first, so the client can read an application's story top to bottom.
export const getEventsByUser = async (
  userId: number,
): Promise<ApplicationEvent[]> => {
  const { rows } = await pool.query(
    "SELECT * FROM application_events WHERE user_id = $1 ORDER BY created_at ASC, id ASC",
    [userId],
  );
  return rows;
};
