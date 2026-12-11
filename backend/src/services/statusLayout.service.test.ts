import { beforeEach, describe, expect, it, vi } from "vitest";

import { defaultStatusLayout, mergeStatusLayout } from "../utils/statusLayout.js";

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
  getStatusLayout,
  saveStatusLayout,
} from "./statusLayout.service.js";

beforeEach(() => {
  mocks.poolQuery.mockReset();
});

describe("getStatusLayout", () => {
  it("reads the layout from the user's row", async () => {
    const layout = defaultStatusLayout();
    mocks.poolQuery.mockResolvedValue({ rows: [{ status_layout: layout }] });

    await expect(getStatusLayout(7)).resolves.toEqual(layout);

    const [sql, params] = mocks.poolQuery.mock.calls[0];
    expect(sql).toContain("SELECT status_layout FROM users WHERE id = $1");
    expect(params).toEqual([7]);
  });

  it("falls back to the default when the column is null or the user is gone", async () => {
    mocks.poolQuery.mockResolvedValueOnce({ rows: [{ status_layout: null }] });
    await expect(getStatusLayout(7)).resolves.toEqual(defaultStatusLayout());

    mocks.poolQuery.mockResolvedValueOnce({ rows: [] });
    await expect(getStatusLayout(7)).resolves.toEqual(defaultStatusLayout());
  });

  it("propagates database errors", async () => {
    mocks.poolQuery.mockRejectedValue(new Error("db"));

    await expect(getStatusLayout(7)).rejects.toThrow("db");
  });
});

describe("saveStatusLayout", () => {
  it("merges the layout, writes it as JSON and returns what was stored", async () => {
    const stored = defaultStatusLayout();
    mocks.poolQuery.mockResolvedValue({ rows: [{ status_layout: stored }] });

    const result = await saveStatusLayout(7, [
      { status: "Applied", visible: true },
    ]);

    expect(result).toEqual(stored);

    const [sql, params] = mocks.poolQuery.mock.calls[0];
    expect(sql).toContain("SET status_layout = $1::jsonb");
    expect(params[0]).toBe(
      JSON.stringify(mergeStatusLayout([{ status: "Applied", visible: true }])),
    );
    expect(params[1]).toBe(7);
  });

  it("propagates database errors so the caller can report them", async () => {
    mocks.poolQuery.mockRejectedValue(new Error("db"));

    await expect(
      saveStatusLayout(7, defaultStatusLayout()),
    ).rejects.toThrow("db");
  });
});
