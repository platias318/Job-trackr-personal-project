import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  poolQuery: vi.fn(),
}));

vi.mock("../config/db.js", () => ({
  pool: { query: mocks.poolQuery },
  withTransaction: vi.fn(),
  lockUserResource: vi.fn(),
  USER_LOCK: { applications: 1, cvs: 2 },
}));

import {
  getEventsByUser,
  recordStatusEvent,
} from "./applicationEvent.service.js";

describe("recordStatusEvent", () => {
  const client = { query: vi.fn() };

  beforeEach(() => {
    client.query.mockResolvedValue({ rows: [] });
  });

  it("inserts on the caller's client so it shares the caller's transaction", async () => {
    await recordStatusEvent(client as never, 3, 7, "Applied", "Interview");

    expect(client.query).toHaveBeenCalledTimes(1);
    const [sql, params] = client.query.mock.calls[0];
    expect(sql).toContain("INSERT INTO application_events");
    expect(params).toEqual([3, 7, "Applied", "Interview", "status_changed"]);
    expect(mocks.poolQuery).not.toHaveBeenCalled();
  });

  it("accepts a null from_status for the creation event", async () => {
    await recordStatusEvent(
      client as never,
      3,
      7,
      null,
      "Applied",
      "created",
    );

    expect(client.query.mock.calls[0][1]).toEqual([
      3,
      7,
      null,
      "Applied",
      "created",
    ]);
  });

  it("marks deletion events", async () => {
    await recordStatusEvent(
      client as never,
      3,
      7,
      "Rejected",
      "Rejected",
      "deleted",
    );

    expect(client.query.mock.calls[0][1]).toEqual([
      3,
      7,
      "Rejected",
      "Rejected",
      "deleted",
    ]);
  });
});

describe("getEventsByUser", () => {
  it("returns only the user's events, oldest first", async () => {
    const rows = [{ id: 1 }, { id: 2 }];
    mocks.poolQuery.mockResolvedValue({ rows });

    await expect(getEventsByUser(7)).resolves.toBe(rows);

    const [sql, params] = mocks.poolQuery.mock.calls[0];
    expect(sql).toContain("WHERE user_id = $1");
    expect(sql).toContain("ORDER BY created_at ASC");
    expect(params).toEqual([7]);
  });

  it("propagates database errors", async () => {
    mocks.poolQuery.mockRejectedValue(new Error("db"));

    await expect(getEventsByUser(7)).rejects.toThrow("db");
  });
});
