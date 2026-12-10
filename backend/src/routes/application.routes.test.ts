import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { authCookie, createTestApp, TEST_USER } from "../test/helpers.js";

const mocks = vi.hoisted(() => ({
  poolQuery: vi.fn(),
  getApplicationsByUser: vi.fn(),
  createApplication: vi.fn(),
  updateApplication: vi.fn(),
  deleteApplication: vi.fn(),
  getEventsByUser: vi.fn(),
  extractJobDraft: vi.fn(),
}));

vi.mock("../config/db.js", () => ({
  pool: { query: mocks.poolQuery },
  withTransaction: vi.fn(),
  lockUserResource: vi.fn(),
  USER_LOCK: { applications: 1, cvs: 2 },
}));

// Keep the real error classes; replace only the data functions.
vi.mock("../services/application.service.js", async (importOriginal) => ({
  ...(await importOriginal<
    typeof import("../services/application.service.js")
  >()),
  getApplicationsByUser: mocks.getApplicationsByUser,
  createApplication: mocks.createApplication,
  updateApplication: mocks.updateApplication,
  deleteApplication: mocks.deleteApplication,
}));

vi.mock("../services/applicationEvent.service.js", () => ({
  getEventsByUser: mocks.getEventsByUser,
}));

vi.mock("../services/jobExtraction.service.js", async (importOriginal) => ({
  ...(await importOriginal<
    typeof import("../services/jobExtraction.service.js")
  >()),
  extractJobDraft: mocks.extractJobDraft,
}));

import {
  ApplicationLimitError,
  InvalidCVError,
} from "../services/application.service.js";
import { ExtractionBusyError } from "../services/jobExtraction.service.js";
import router from "./application.routes.js";

const app = createTestApp("/api/applications", router);

const validBody = {
  company_name: "Acme",
  job_title: "Dev",
  status: "Applied",
  date_applied: "2026-11-01",
};

const authed = () => ({ Cookie: authCookie() });

beforeEach(() => {
  mocks.poolQuery.mockResolvedValue({ rows: [TEST_USER] }); // auth middleware lookup
});

describe("authentication", () => {
  it.each([
    ["GET", "/api/applications"],
    ["GET", "/api/applications/events"],
    ["POST", "/api/applications"],
    ["PUT", "/api/applications/1"],
    ["DELETE", "/api/applications/1"],
  ] as const)("%s %s requires a session", async (method, url) => {
    const res = await request(app)[method.toLowerCase() as "get"](url);

    expect(res.status).toBe(401);
    expect(res.body).toEqual({ error: "User not authenticated" });
    expect(mocks.getApplicationsByUser).not.toHaveBeenCalled();
    expect(mocks.createApplication).not.toHaveBeenCalled();
    expect(mocks.updateApplication).not.toHaveBeenCalled();
    expect(mocks.deleteApplication).not.toHaveBeenCalled();
    expect(mocks.getEventsByUser).not.toHaveBeenCalled();
  });
});

describe("GET /api/applications/events", () => {
  it("returns the signed-in user's status history", async () => {
    const events = [{ id: 1, application_id: 3, to_status: "Rejected" }];
    mocks.getEventsByUser.mockResolvedValue(events);

    const res = await request(app)
      .get("/api/applications/events")
      .set(authed());

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ events });
    expect(mocks.getEventsByUser).toHaveBeenCalledWith(TEST_USER.id);
    expect(mocks.getApplicationsByUser).not.toHaveBeenCalled();
  });

  it("returns 500 when the service fails", async () => {
    mocks.getEventsByUser.mockRejectedValue(new Error("db"));

    const res = await request(app)
      .get("/api/applications/events")
      .set(authed());

    expect(res.status).toBe(500);
    expect(res.body).toEqual({ error: "Failed to fetch application history" });
  });
});

describe("GET /api/applications", () => {
  it("returns the signed-in user's applications", async () => {
    const applications = [{ id: 1 }, { id: 2 }];
    mocks.getApplicationsByUser.mockResolvedValue(applications);

    const res = await request(app).get("/api/applications").set(authed());

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ applications });
    expect(mocks.getApplicationsByUser).toHaveBeenCalledWith(TEST_USER.id);
  });

  it("returns 500 when the service fails", async () => {
    mocks.getApplicationsByUser.mockRejectedValue(new Error("db"));

    const res = await request(app).get("/api/applications").set(authed());

    expect(res.status).toBe(500);
    expect(res.body).toEqual({ error: "Failed to fetch applications" });
  });
});

describe("POST /api/applications", () => {
  it("creates an application for the signed-in user and returns 201", async () => {
    const created = { id: 1, ...validBody };
    mocks.createApplication.mockResolvedValue(created);

    const res = await request(app)
      .post("/api/applications")
      .set(authed())
      .send(validBody);

    expect(res.status).toBe(201);
    expect(res.body).toEqual({ application: created });
    expect(mocks.createApplication).toHaveBeenCalledWith(
      TEST_USER.id,
      expect.objectContaining(validBody),
    );
  });

  it("turns empty optional strings into null", async () => {
    mocks.createApplication.mockResolvedValue({ id: 1 });

    await request(app)
      .post("/api/applications")
      .set(authed())
      .send({
        ...validBody,
        job_link: "",
        linkedin_link: "",
        notes: "",
        follow_up_date: "",
      });

    expect(mocks.createApplication).toHaveBeenCalledWith(
      TEST_USER.id,
      expect.objectContaining({
        job_link: null,
        linkedin_link: null,
        notes: null,
        follow_up_date: null,
      }),
    );
  });

  it("always uses the authenticated user, never a user_id from the body", async () => {
    mocks.createApplication.mockResolvedValue({ id: 1 });

    await request(app)
      .post("/api/applications")
      .set(authed())
      .send({ ...validBody, user_id: 999 });

    expect(mocks.createApplication.mock.calls[0][0]).toBe(TEST_USER.id);
  });

  it.each([
    ["a missing company", { ...validBody, company_name: "" }, "Missing required fields"],
    ["an unknown status", { ...validBody, status: "Hired" }, "Invalid status"],
    ["notes over 500 characters", { ...validBody, notes: "a".repeat(501) }, "Notes too long"],
    ["an impossible follow-up date", { ...validBody, follow_up_date: "2026-02-30" }, "Invalid follow-up date"],
  ])("rejects %s with 400 and does not call the service", async (_l, body, error) => {
    const res = await request(app)
      .post("/api/applications")
      .set(authed())
      .send(body);

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error });
    expect(mocks.createApplication).not.toHaveBeenCalled();
  });

  it("returns 400 with the limit message when the user is at the limit", async () => {
    mocks.createApplication.mockRejectedValue(new ApplicationLimitError());

    const res = await request(app)
      .post("/api/applications")
      .set(authed())
      .send(validBody);

    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/maximum of 20 applications/);
  });

  it("passes the chosen CV through and defaults to no CV", async () => {
    mocks.createApplication.mockResolvedValue({ id: 1 });

    await request(app)
      .post("/api/applications")
      .set(authed())
      .send({ ...validBody, cv_id: 4 });
    await request(app).post("/api/applications").set(authed()).send(validBody);

    expect(mocks.createApplication.mock.calls[0][1]).toMatchObject({ cv_id: 4 });
    expect(mocks.createApplication.mock.calls[1][1]).toMatchObject({
      cv_id: null,
    });
  });

  it("rejects a malformed cv_id with 400 before reaching the service", async () => {
    const res = await request(app)
      .post("/api/applications")
      .set(authed())
      .send({ ...validBody, cv_id: "abc" });

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: "Invalid CV" });
    expect(mocks.createApplication).not.toHaveBeenCalled();
  });

  it("returns 400 when the CV is not the user's", async () => {
    mocks.createApplication.mockRejectedValue(new InvalidCVError());

    const res = await request(app)
      .post("/api/applications")
      .set(authed())
      .send({ ...validBody, cv_id: 9 });

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: "CV not found" });
  });

  it("returns a clean 500 when the database fails", async () => {
    mocks.createApplication.mockRejectedValue(new Error("db down"));

    const res = await request(app)
      .post("/api/applications")
      .set(authed())
      .send(validBody);

    expect(res.status).toBe(500);
    expect(res.body).toEqual({ error: "Failed to create application" });
  });
});

describe("PUT /api/applications/:id", () => {
  it("updates and returns the application", async () => {
    const updated = { id: 3, status: "Interview" };
    mocks.updateApplication.mockResolvedValue(updated);

    const res = await request(app)
      .put("/api/applications/3")
      .set(authed())
      .send({ status: "Interview" });

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ application: updated });
    expect(mocks.updateApplication).toHaveBeenCalledWith(3, TEST_USER.id, {
      status: "Interview",
    });
  });

  it.each(["abc", "12abc", "0", "-5", "1.5"])("rejects the id %j with 400", async (id) => {
    const res = await request(app)
      .put(`/api/applications/${id}`)
      .set(authed())
      .send({ status: "Offer" });

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: "Invalid id" });
    expect(mocks.updateApplication).not.toHaveBeenCalled();
  });

  it("validates the body", async () => {
    const res = await request(app)
      .put("/api/applications/3")
      .set(authed())
      .send({ status: "Nope" });

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: "Invalid status" });
    expect(mocks.updateApplication).not.toHaveBeenCalled();
  });

  it("returns 404 when the application is missing or belongs to someone else", async () => {
    mocks.updateApplication.mockResolvedValue(null);

    const res = await request(app)
      .put("/api/applications/3")
      .set(authed())
      .send({ status: "Offer" });

    expect(res.status).toBe(404);
    expect(res.body).toEqual({ error: "Application not found" });
  });

  it("accepts cv_id: null to unlink the CV", async () => {
    mocks.updateApplication.mockResolvedValue({ id: 3, cv_id: null });

    const res = await request(app)
      .put("/api/applications/3")
      .set(authed())
      .send({ cv_id: null });

    expect(res.status).toBe(200);
    expect(mocks.updateApplication).toHaveBeenCalledWith(3, TEST_USER.id, {
      cv_id: null,
    });
  });

  it("returns 400 (not 500) when the CV is not the user's", async () => {
    mocks.updateApplication.mockRejectedValue(new InvalidCVError());

    const res = await request(app)
      .put("/api/applications/3")
      .set(authed())
      .send({ cv_id: 9 });

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: "CV not found" });
  });

  it("returns 500 when the service fails", async () => {
    mocks.updateApplication.mockRejectedValue(new Error("db"));

    const res = await request(app)
      .put("/api/applications/3")
      .set(authed())
      .send({ status: "Offer" });

    expect(res.status).toBe(500);
    expect(res.body).toEqual({ error: "Failed to update application" });
  });
});

describe("DELETE /api/applications/:id", () => {
  it("deletes the application", async () => {
    mocks.deleteApplication.mockResolvedValue(true);

    const res = await request(app).delete("/api/applications/3").set(authed());

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ message: "Application deleted" });
    expect(mocks.deleteApplication).toHaveBeenCalledWith(3, TEST_USER.id);
  });

  it("rejects an invalid id with 400", async () => {
    const res = await request(app).delete("/api/applications/12abc").set(authed());

    expect(res.status).toBe(400);
    expect(mocks.deleteApplication).not.toHaveBeenCalled();
  });

  it("returns 404 when nothing was deleted", async () => {
    mocks.deleteApplication.mockResolvedValue(false);

    const res = await request(app).delete("/api/applications/3").set(authed());

    expect(res.status).toBe(404);
    expect(res.body).toEqual({ error: "Application not found" });
  });

  it("returns 500 when the service fails", async () => {
    mocks.deleteApplication.mockRejectedValue(new Error("db"));

    const res = await request(app).delete("/api/applications/3").set(authed());

    expect(res.status).toBe(500);
    expect(res.body).toEqual({ error: "Failed to delete application" });
  });
});

describe("POST /api/applications/parse-description", () => {
  const url = "/api/applications/parse-description";
  const description = "Junior developer wanted at Acme in Athens. ".repeat(3);

  it("requires a session", async () => {
    const res = await request(app).post(url).send({ description });

    expect(res.status).toBe(401);
    expect(mocks.extractJobDraft).not.toHaveBeenCalled();
  });

  it("rejects text that is too short", async () => {
    const res = await request(app)
      .post(url)
      .set(authed())
      .send({ description: "dev" });

    expect(res.status).toBe(400);
    expect(mocks.extractJobDraft).not.toHaveBeenCalled();
  });

  it("returns a draft without saving anything", async () => {
    const draft = { company_name: "Acme", job_title: "Dev", notes: "" };
    mocks.extractJobDraft.mockResolvedValue(draft);

    const res = await request(app)
      .post(url)
      .set(authed())
      .send({ description });

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ draft });
    expect(mocks.createApplication).not.toHaveBeenCalled();
  });

  it("returns 502 when the AI call fails", async () => {
    mocks.extractJobDraft.mockRejectedValue(new Error("boom"));

    const res = await request(app)
      .post(url)
      .set(authed())
      .send({ description });

    expect(res.status).toBe(502);
  });

  it("says the AI provider is at its limit", async () => {
    mocks.extractJobDraft.mockRejectedValue(new ExtractionBusyError());

    const res = await request(app)
      .post(url)
      .set(authed())
      .send({ description });

    expect(res.status).toBe(429);
    expect(res.body.code).toBe("ai_busy");
  });

  it("says the user hit their own per-minute limit", async () => {
    // A user id the other tests have not used starts with a fresh window.
    mocks.poolQuery.mockResolvedValue({ rows: [{ ...TEST_USER, id: 999 }] });
    mocks.extractJobDraft.mockResolvedValue({
      company_name: "",
      job_title: "",
      notes: "",
    });

    const statuses: number[] = [];
    for (let i = 0; i < 6; i += 1) {
      const res = await request(app)
        .post(url)
        .set(authed())
        .send({ description });
      statuses.push(res.status);
      if (res.status === 429) {
        expect(res.body).toEqual({
          error: "Too many requests, wait a minute",
          code: "rate_limited",
        });
      }
    }

    expect(statuses).toEqual([200, 200, 200, 200, 200, 429]);
  });
});
