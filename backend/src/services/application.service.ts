import { PoolClient } from "pg";

import {
  lockUserResource,
  pool,
  USER_LOCK,
  withTransaction,
} from "../config/db.js";
import {
  Application,
  CreateApplicationPayload,
  MAX_APPLICATIONS,
  UpdateApplicationPayload,
} from "../types/application.types.js";
import { recordStatusEvent } from "./applicationEvent.service.js";

export class ApplicationLimitError extends Error {
  constructor() {
    super(`You have reached the maximum of ${MAX_APPLICATIONS} applications`);
    this.name = "ApplicationLimitError";
  }
}

export class InvalidCVError extends Error {
  constructor() {
    super("CV not found");
    this.name = "InvalidCVError";
  }
}

// A cv_id from the client is only accepted if that CV belongs to the user and
// is a resume: cover letters and reference letters never take part in an
// application. FOR SHARE keeps the CV row from being deleted by a parallel
// request until this transaction ends, so the foreign key cannot fail halfway
// through.
const assertCvOwnedByUser = async (
  client: PoolClient,
  cvId: number | null | undefined,
  userId: number,
): Promise<void> => {
  if (cvId === null || cvId === undefined) return;

  const { rows } = await client.query(
    "SELECT id FROM cvs WHERE id = $1 AND user_id = $2 AND kind = 'resume' FOR SHARE",
    [cvId, userId],
  );
  if (!rows[0]) throw new InvalidCVError();
};

export const getApplicationsByUser = async (
  userId: number,
): Promise<Application[]> => {
  const { rows } = await pool.query(
    "SELECT * FROM applications WHERE user_id = $1 ORDER BY date_applied DESC, created_at DESC",
    [userId],
  );
  return rows;
};

// The limit check and the insert run in one transaction under a per-user lock,
// so parallel requests cannot push a user past MAX_APPLICATIONS.
export const createApplication = (
  userId: number,
  data: CreateApplicationPayload,
): Promise<Application> =>
  withTransaction(async (client) => {
    await lockUserResource(client, USER_LOCK.applications, userId);

    const { rows: counted } = await client.query(
      "SELECT COUNT(*)::int AS count FROM applications WHERE user_id = $1",
      [userId],
    );
    if (counted[0].count >= MAX_APPLICATIONS) {
      throw new ApplicationLimitError();
    }

    await assertCvOwnedByUser(client, data.cv_id, userId);

    const { rows } = await client.query(
      `INSERT INTO applications (user_id, company_name, job_title, status, date_applied, job_link, linkedin_link, notes, follow_up_date, cv_id)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
       RETURNING *`,
      [
        userId,
        data.company_name,
        data.job_title,
        data.status,
        data.date_applied,
        data.job_link ?? null,
        data.linkedin_link ?? null,
        data.notes ?? null,
        data.follow_up_date ?? null,
        data.cv_id ?? null,
      ],
    );
    await recordStatusEvent(
      client,
      rows[0].id,
      userId,
      null,
      rows[0].status,
      "created",
    );
    return rows[0];
  });

export const updateApplication = (
  id: number,
  userId: number,
  data: UpdateApplicationPayload,
): Promise<Application | null> =>
  withTransaction(async (client) => {
    await assertCvOwnedByUser(client, data.cv_id, userId);

    // Lock the row and remember the old status so a real change can be logged.
    let previousStatus: Application["status"] | null = null;
    if (data.status !== undefined) {
      const { rows: current } = await client.query(
        "SELECT status FROM applications WHERE id = $1 AND user_id = $2 FOR UPDATE",
        [id, userId],
      );
      previousStatus = current[0]?.status ?? null;
    }

    const { rows } = await client.query(
      `UPDATE applications
       SET company_name   = COALESCE($1, company_name),
           job_title      = COALESCE($2, job_title),
           status         = COALESCE($3, status),
           date_applied   = COALESCE($4, date_applied),
           job_link       = CASE WHEN $5::boolean  THEN $6::text  ELSE job_link END,
           linkedin_link  = CASE WHEN $7::boolean  THEN $8::text  ELSE linkedin_link END,
           notes          = CASE WHEN $9::boolean  THEN $10::text ELSE notes END,
           follow_up_date = CASE WHEN $11::boolean THEN $12::date ELSE follow_up_date END,
           cv_id          = CASE WHEN $13::boolean THEN $14::int  ELSE cv_id END,
           updated_at     = NOW()
       WHERE id = $15 AND user_id = $16
       RETURNING *`,
      [
        data.company_name,
        data.job_title,
        data.status,
        data.date_applied,
        data.job_link !== undefined,
        data.job_link ?? null,
        data.linkedin_link !== undefined,
        data.linkedin_link ?? null,
        data.notes !== undefined,
        data.notes ?? null,
        data.follow_up_date !== undefined,
        data.follow_up_date ?? null,
        data.cv_id !== undefined,
        data.cv_id ?? null,
        id,
        userId,
      ],
    );

    const updated: Application | undefined = rows[0];
    if (updated && previousStatus && previousStatus !== updated.status) {
      await recordStatusEvent(
        client,
        id,
        userId,
        previousStatus,
        updated.status,
      );
    }
    return updated ?? null;
  });

// One statement: the deleted row's status feeds the history event, so a
// deleted application keeps counting in the stats while its data is gone.
// The event carries no company, title, notes or links on purpose.
export const deleteApplication = async (
  id: number,
  userId: number,
): Promise<boolean> => {
  const { rows } = await pool.query(
    `WITH removed AS (
       DELETE FROM applications
       WHERE id = $1 AND user_id = $2
       RETURNING status
     ), logged AS (
       INSERT INTO application_events (application_id, user_id, from_status, to_status, event_type)
       SELECT $1, $2, status, status, 'deleted' FROM removed
     )
     SELECT COUNT(*)::int AS removed FROM removed`,
    [id, userId],
  );
  return (rows[0]?.removed ?? 0) > 0;
};
