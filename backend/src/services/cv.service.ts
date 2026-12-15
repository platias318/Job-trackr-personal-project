import {
  lockUserResource,
  pool,
  USER_LOCK,
  withTransaction,
} from "../config/db.js";
import {
  CreateCVPayload,
  CV,
  CVKind,
  MAX_CVS,
  ReplaceCVFileResult,
  UpdateCVPayload,
} from "../types/cv.types.js";

export class CVLimitError extends Error {
  constructor() {
    super(`You have reached the maximum of ${MAX_CVS} documents`);
    this.name = "CVLimitError";
  }
}

export const getCVsByUser = async (userId: number): Promise<CV[]> => {
  const { rows } = await pool.query(
    "SELECT * FROM cvs WHERE user_id = $1 ORDER BY kind, is_default DESC, created_at DESC",
    [userId],
  );
  return rows;
};

export const getCVCount = async (userId: number): Promise<number> => {
  const { rows } = await pool.query(
    "SELECT COUNT(*)::int AS count FROM cvs WHERE user_id = $1",
    [userId],
  );
  return rows[0].count;
};

// The limit check, the "only one default" bookkeeping and the insert run in
// one transaction under a per-user lock, so parallel uploads cannot exceed
// MAX_CVS and a failed insert cannot leave the user without their default.
// The limit is a single pool across all kinds; "default" is per kind, so a
// default cover letter never clears the default resume.
export const createCV = (userId: number, data: CreateCVPayload): Promise<CV> =>
  withTransaction(async (client) => {
    await lockUserResource(client, USER_LOCK.cvs, userId);

    const { rows: counted } = await client.query(
      "SELECT COUNT(*)::int AS count FROM cvs WHERE user_id = $1",
      [userId],
    );
    if (counted[0].count >= MAX_CVS) {
      throw new CVLimitError();
    }

    if (data.is_default) {
      await client.query(
        "UPDATE cvs SET is_default = FALSE WHERE user_id = $1 AND kind = $2",
        [userId, data.kind],
      );
    }

    const { rows } = await client.query(
      `INSERT INTO cvs (user_id, kind, name, version_label, notes, is_default, file_url)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [
        userId,
        data.kind,
        data.name,
        data.version_label,
        data.notes,
        data.is_default,
        data.file_url,
      ],
    );
    return rows[0];
  });

// Confirms the CV exists and belongs to the user *before* touching any other
// row. Previously a PUT for a missing id still cleared the user's real default.
export const updateCV = (
  id: number,
  userId: number,
  data: UpdateCVPayload,
): Promise<CV | null> =>
  withTransaction(async (client) => {
    await lockUserResource(client, USER_LOCK.cvs, userId);

    const { rows: owned } = await client.query(
      "SELECT id, kind FROM cvs WHERE id = $1 AND user_id = $2 FOR UPDATE",
      [id, userId],
    );
    if (!owned[0]) return null;

    const kind = owned[0].kind as CVKind;
    // "Default reference letter" is meaningless, so references never carry it.
    const isDefault = kind === "reference" ? null : (data.is_default ?? null);

    if (isDefault) {
      await client.query(
        "UPDATE cvs SET is_default = FALSE WHERE user_id = $1 AND kind = $2 AND id <> $3",
        [userId, kind, id],
      );
    }

    const { rows } = await client.query(
      `UPDATE cvs
       SET name          = COALESCE($1, name),
           version_label = COALESCE($2, version_label),
           notes         = COALESCE($3, notes),
           is_default    = COALESCE($4, is_default),
           updated_at    = NOW()
       WHERE id = $5 AND user_id = $6
       RETURNING *`,
      [data.name, data.version_label, data.notes, isDefault, id, userId],
    );
    return rows[0] ?? null;
  });

// Swaps the stored PDF while keeping the row, its kind, its default flag and
// therefore every applications.cv_id that points at it. Returns the old URL so
// the route can delete the replaced blob after the row is safely updated.
export const replaceCVFile = (
  id: number,
  userId: number,
  fileUrl: string,
): Promise<ReplaceCVFileResult | null> =>
  withTransaction(async (client) => {
    await lockUserResource(client, USER_LOCK.cvs, userId);

    const { rows: owned } = await client.query(
      "SELECT file_url FROM cvs WHERE id = $1 AND user_id = $2 FOR UPDATE",
      [id, userId],
    );
    if (!owned[0]) return null;

    const { rows } = await client.query(
      `UPDATE cvs
       SET file_url   = $1,
           updated_at = NOW()
       WHERE id = $2 AND user_id = $3
       RETURNING *`,
      [fileUrl, id, userId],
    );

    return {
      cv: rows[0],
      previousFileUrl: owned[0].file_url as string | null,
    };
  });

export const deleteCV = async (
  id: number,
  userId: number,
): Promise<{ deleted: boolean; fileUrl: string | null }> => {
  const { rows } = await pool.query(
    "DELETE FROM cvs WHERE id = $1 AND user_id = $2 RETURNING file_url",
    [id, userId],
  );
  if (!rows[0]) return { deleted: false, fileUrl: null };
  return { deleted: true, fileUrl: rows[0].file_url };
};
