import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { authCookie, createTestApp, TEST_USER } from "../test/helpers.js";
import { defaultStatusLayout } from "../utils/statusLayout.js";

const mocks = vi.hoisted(() => ({
  poolQuery: vi.fn(),
  getStatusLayout: vi.fn(),
  saveStatusLayout: vi.fn(),
}));

vi.mock("../config/db.js", () => ({
  pool: { query: mocks.poolQuery },
  withTransaction: vi.fn(),
  lockUserResource: vi.fn(),
  USER_LOCK: { applications: 1, cvs: 2 },
}));

vi.mock("../services/statusLayout.service.js", () => ({
  getStatusLayout: mocks.getStatusLayout,
  saveStatusLayout: mocks.saveStatusLayout,
}));

import router from "./preferences.routes.js";

const app = createTestApp("/api/preferences", router);
const authed = () => ({ Cookie: authCookie() });
const url = "/api/preferences/status-layout";

beforeEach(() => {
  mocks.poolQuery.mockResolvedValue({ rows: [TEST_USER] }); // auth lookup
});

describe("authentication", () => {
  it.each([
    ["GET", url],
    ["PATCH", url],
  ] as const)("%s %s requires a session", async (method, path) => {
    const res = await request(app)[method.toLowerCase() as "get"](path);

    expect(res.status).toBe(401);
    expect(mocks.getStatusLayout).not.toHaveBeenCalled();
    expect(mocks.saveStatusLayout).not.toHaveBeenCalled();
  });
});

describe("GET /api/preferences/status-layout", () => {
  it("returns the user's layout", async () => {
    const layout = defaultStatusLayout();
    mocks.getStatusLayout.mockResolvedValue(layout);

    const res = await request(app).get(url).set(authed());

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ layout });
    expect(mocks.getStatusLayout).toHaveBeenCalledWith(TEST_USER.id);
  });

  it("returns 500 when the layout cannot be read", async () => {
    mocks.getStatusLayout.mockRejectedValue(new Error("db"));

    const res = await request(app).get(url).set(authed());

    expect(res.status).toBe(500);
    expect(res.body).toEqual({ error: "Failed to fetch the status layout" });
  });
});

describe("PATCH /api/preferences/status-layout", () => {
  it("saves a valid layout and returns the stored one", async () => {
    const layout = defaultStatusLayout();
    mocks.saveStatusLayout.mockResolvedValue(layout);

    const res = await request(app).patch(url).set(authed()).send({ layout });

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ layout });
    expect(mocks.saveStatusLayout).toHaveBeenCalledWith(TEST_USER.id, layout);
  });

  it("rejects an unknown status without touching the database", async () => {
    const res = await request(app)
      .patch(url)
      .set(authed())
      .send({ layout: [{ status: "Saved", visible: true }] });

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: "Invalid status" });
    expect(mocks.saveStatusLayout).not.toHaveBeenCalled();
  });

  it("rejects a layout that hides every status", async () => {
    const res = await request(app)
      .patch(url)
      .set(authed())
      .send({ layout: [{ status: "Applied", visible: false }] });

    expect(res.status).toBe(400);
    expect(res.body).toEqual({
      error: "At least one status must be visible",
    });
    expect(mocks.saveStatusLayout).not.toHaveBeenCalled();
  });

  it("returns 500 when the save fails", async () => {
    mocks.saveStatusLayout.mockRejectedValue(new Error("db"));

    const res = await request(app)
      .patch(url)
      .set(authed())
      .send({ layout: defaultStatusLayout() });

    expect(res.status).toBe(500);
    expect(res.body).toEqual({ error: "Failed to save the status layout" });
  });
});
