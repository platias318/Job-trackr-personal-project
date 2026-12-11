import { pool } from "../config/db.js";
import type { StatusLayoutEntry } from "../types/application.types.js";
import { mergeStatusLayout } from "../utils/statusLayout.js";

// A missing column (or a row that predates the feature) yields the default
// layout: the original eight statuses, in canonical order.
export const getStatusLayout = async (
  userId: number,
): Promise<StatusLayoutEntry[]> => {
  const { rows } = await pool.query(
    "SELECT status_layout FROM users WHERE id = $1",
    [userId],
  );

  return mergeStatusLayout(rows[0]?.status_layout);
};

// The whole layout is written in one statement, so a failed save leaves the
// previous layout untouched.
export const saveStatusLayout = async (
  userId: number,
  layout: unknown,
): Promise<StatusLayoutEntry[]> => {
  const merged = mergeStatusLayout(layout);

  const { rows } = await pool.query(
    `UPDATE users
        SET status_layout = $1::jsonb
      WHERE id = $2
      RETURNING status_layout`,
    [JSON.stringify(merged), userId],
  );

  return mergeStatusLayout(rows[0]?.status_layout);
};
