import jwt from "jsonwebtoken";
import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  authCookie,
  createTestApp,
  setCookieOf,
  TEST_USER,
} from "../test/helpers.js";
import {
  signExchangeToken,
  signToken,
  verifyExchangeToken,
  verifyToken,
} from "../utils/jwt.js";

const mocks = vi.hoisted(() => ({
  query: vi.fn(),
  sendVerificationCode: vi.fn(),
  authenticate: vi.fn(),
  oauthUser: { current: null as null | { id: number } },
}));

vi.mock("../config/db.js", () => ({ pool: { query: mocks.query } }));
vi.mock("../utils/email.js", () => ({
  sendVerificationCode: mocks.sendVerificationCode,
}));
// A fake Passport: records how it was configured, then either "logs in"
// mocks.oauthUser.current or redirects to the failure URL.
vi.mock("../config/passport.js", () => ({
  default: {
    authenticate: mocks.authenticate.mockImplementation(
      (_strategy: string, options: { failureRedirect?: string }) =>
        (
          req: { user?: unknown },
          res: { redirect: (url: string) => void },
          next: () => void,
        ) => {
          if (options.failureRedirect && !mocks.oauthUser.current) {
            return res.redirect(options.failureRedirect);
          }
          if (mocks.oauthUser.current) req.user = mocks.oauthUser.current;
          if (!options.failureRedirect) {
            return res.redirect("https://accounts.google.com/o/oauth2/v2/auth");
          }
          next();
        },
    ),
  },
}));
// Make the generated code predictable; keep every other OTP export real.
vi.mock("../utils/otp.js", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../utils/otp.js")>()),
  generateCode: () => "123456",
}));

import router from "./auth.routes.js";

// Passport is configured while the router module loads; copy those calls now,
// because the per-test mock reset would clear them.
const authenticateCalls = [...mocks.authenticate.mock.calls];

const app = createTestApp("/api/auth", router);
const post = (path: string) => request(app).post(`/api/auth${path}`);
const get = (path: string) => request(app).get(`/api/auth${path}`);

beforeEach(() => {
  mocks.oauthUser.current = null;
  mocks.sendVerificationCode.mockResolvedValue(undefined);
});

describe("POST /email/send-code", () => {
  it.each([
    ["missing", {}],
    ["empty", { email: "" }],
    ["not an email", { email: "not-an-email" }],
    ["not a string", { email: 42 }],
  ])("rejects an email that is %s", async (_label, body) => {
    const res = await post("/email/send-code").send(body);

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: "A valid email is required" });
    expect(mocks.query).not.toHaveBeenCalled();
    expect(mocks.sendVerificationCode).not.toHaveBeenCalled();
  });

  it("stores a code for the normalised email and emails it", async () => {
    mocks.query.mockResolvedValue({ rowCount: 1 });

    const res = await post("/email/send-code").send({ email: "  USER@Example.COM " });

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ message: "Code sent" });

    const [sql, params] = mocks.query.mock.calls[0];
    expect(sql).toContain("INSERT INTO verification_codes");
    expect(sql).toContain("ON CONFLICT (email)");
    // The cooldown itself: an existing code is only replaced once it is old
    // enough, otherwise no row is written (rowCount 0 -> 429).
    expect(sql).toMatch(
      /WHERE\s+verification_codes\.expires_at\s*<=\s*NOW\(\)\s*\+\s*make_interval\(secs => \$4::int\)/,
    );
    // email, code, TTL minutes, cooldown window = 10 min - 60 s = 540 s
    expect(params).toEqual(["user@example.com", "123456", 10, 540]);
    expect(mocks.sendVerificationCode).toHaveBeenCalledWith(
      "user@example.com",
      "123456",
    );
  });

  it("returns 429 with Retry-After during the cooldown, and sends no email", async () => {
    mocks.query.mockResolvedValue({ rowCount: 0 });

    const res = await post("/email/send-code").send({ email: "user@example.com" });

    expect(res.status).toBe(429);
    expect(res.headers["retry-after"]).toBe("60");
    expect(res.body.error).toMatch(/wait a minute/i);
    expect(mocks.sendVerificationCode).not.toHaveBeenCalled();
  });

  it("frees the slot and returns 500 when the email cannot be sent", async () => {
    mocks.query.mockResolvedValue({ rowCount: 1 });
    mocks.sendVerificationCode.mockRejectedValue(new Error("resend down"));

    const res = await post("/email/send-code").send({ email: "user@example.com" });

    expect(res.status).toBe(500);
    expect(res.body).toEqual({ error: "Failed to send code" });
    const [sql, params] = mocks.query.mock.calls[1];
    expect(sql).toContain("DELETE FROM verification_codes");
    expect(params).toEqual(["user@example.com", "123456"]);
  });

  it("returns 500 and sends nothing when the database fails", async () => {
    mocks.query.mockRejectedValue(new Error("db down"));

    const res = await post("/email/send-code").send({ email: "user@example.com" });

    expect(res.status).toBe(500);
    expect(mocks.sendVerificationCode).not.toHaveBeenCalled();
  });
});

describe("POST /email/verify-code", () => {
  const verify = (body: object = { email: "user@example.com", code: "123456" }) =>
    post("/email/verify-code").send(body);

  it.each([
    ["no code", { email: "user@example.com" }],
    ["a 5-digit code", { email: "user@example.com", code: "12345" }],
    ["a 7-digit code", { email: "user@example.com", code: "1234567" }],
    ["a non-numeric code", { email: "user@example.com", code: "12a456" }],
    ["a numeric (non-string) code", { email: "user@example.com", code: 123456 }],
    ["no email", { code: "123456" }],
    ["an invalid email", { email: "nope", code: "123456" }],
  ])("rejects %s with 400 before touching the database", async (_l, body) => {
    const res = await verify(body);

    expect(res.status).toBe(400);
    expect(mocks.query).not.toHaveBeenCalled();
  });

  it("consumes an attempt atomically, limited to 5, only for unexpired codes", async () => {
    mocks.query.mockResolvedValueOnce({ rows: [] });

    await verify();

    const [sql, params] = mocks.query.mock.calls[0];
    expect(sql).toContain("SET attempts = attempts + 1");
    expect(sql).toContain("expires_at > NOW()");
    expect(sql).toContain("attempts < $2");
    expect(params).toEqual(["user@example.com", 5]);
  });

  it("returns 401 when there is no live code (expired or attempts used up)", async () => {
    mocks.query.mockResolvedValueOnce({ rows: [] });

    const res = await verify();

    expect(res.status).toBe(401);
    expect(res.body).toEqual({ error: "Invalid or expired code" });
    expect(setCookieOf(res)).toBe("");
  });

  it("returns 401 for a wrong code and creates no user or cookie", async () => {
    mocks.query.mockResolvedValueOnce({ rows: [{ code: "654321" }] });

    const res = await verify();

    expect(res.status).toBe(401);
    expect(res.body).toEqual({ error: "Invalid or expired code" });
    expect(setCookieOf(res)).toBe("");
    expect(mocks.query).toHaveBeenCalledTimes(1); // nothing deleted, nothing created
  });

  it("logs in an existing verified user: deletes the code, sets a session cookie", async () => {
    mocks.query
      .mockResolvedValueOnce({ rows: [{ code: "123456" }] }) // attempt + code
      .mockResolvedValueOnce({ rows: [] }) // delete code
      .mockResolvedValueOnce({ rows: [{ id: 7, email: "user@example.com", email_verified: true }] });

    const res = await verify();

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ ok: true });

    expect(mocks.query.mock.calls[1][0]).toContain("DELETE FROM verification_codes");
    const lookup = mocks.query.mock.calls[2];
    expect(lookup[0]).toContain("LOWER(email) = $1");
    expect(lookup[1]).toEqual(["user@example.com"]);
    expect(mocks.query).toHaveBeenCalledTimes(3); // no INSERT, no UPDATE

    const cookie = setCookieOf(res);
    expect(cookie).toMatch(/^token=/);
    expect(cookie).toContain("HttpOnly");
    expect(cookie).toContain("SameSite=Lax");
    expect(cookie).not.toContain("Secure");
    const token = cookie.match(/^token=([^;]+)/)![1];
    expect(verifyToken(token)).toEqual({ id: 7 });
  });

  it("marks an existing but unverified user as verified", async () => {
    mocks.query
      .mockResolvedValueOnce({ rows: [{ code: "123456" }] })
      .mockResolvedValueOnce({ rows: [] })
      .mockResolvedValueOnce({ rows: [{ id: 7, email_verified: false }] })
      .mockResolvedValueOnce({ rows: [] });

    const res = await verify();

    expect(res.status).toBe(200);
    expect(mocks.query.mock.calls[3][0]).toContain("email_verified = TRUE");
    expect(mocks.query.mock.calls[3][1]).toEqual([7]);
  });

  it("creates a new user named after the email's local part", async () => {
    mocks.query
      .mockResolvedValueOnce({ rows: [{ code: "123456" }] })
      .mockResolvedValueOnce({ rows: [] })
      .mockResolvedValueOnce({ rows: [] }) // no existing user
      .mockResolvedValueOnce({ rows: [{ id: 21, email: "new.person@example.com" }] });

    const res = await verify({ email: "New.Person@Example.com", code: "123456" });

    expect(res.status).toBe(200);
    const insert = mocks.query.mock.calls[3];
    expect(insert[0]).toContain("INSERT INTO users");
    expect(insert[1]).toEqual(["new.person@example.com", "new.person"]);
    const token = setCookieOf(res).match(/^token=([^;]+)/)![1];
    expect(verifyToken(token)).toEqual({ id: 21 });
  });

  it("sets Secure and SameSite=None cookies in production", async () => {
    vi.stubEnv("NODE_ENV", "production");
    mocks.query
      .mockResolvedValueOnce({ rows: [{ code: "123456" }] })
      .mockResolvedValueOnce({ rows: [] })
      .mockResolvedValueOnce({ rows: [{ id: 7, email_verified: true }] });

    const res = await verify();

    const cookie = setCookieOf(res);
    expect(cookie).toContain("Secure");
    expect(cookie).toContain("SameSite=None");
    expect(cookie).toContain("HttpOnly");
  });

  it("returns 500 when the database fails", async () => {
    mocks.query.mockRejectedValue(new Error("db down"));

    const res = await verify();

    expect(res.status).toBe(500);
    expect(res.body).toEqual({ error: "Something went wrong" });
  });
});

describe("GET /exchange", () => {
  it("requires a code", async () => {
    const res = await get("/exchange");

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: "No code provided" });
  });

  it("swaps a valid exchange token for a session cookie", async () => {
    mocks.query.mockResolvedValue({ rows: [TEST_USER] });

    const res = await get(`/exchange?code=${signExchangeToken(TEST_USER.id)}`);

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ ok: true });
    const cookie = setCookieOf(res);
    expect(cookie).toContain("HttpOnly");
    const token = cookie.match(/^token=([^;]+)/)![1];
    // The cookie holds a real SESSION token, not the exchange token
    expect(verifyToken(token)).toEqual({ id: TEST_USER.id });
    expect(() => verifyExchangeToken(token)).toThrow();
  });

  it("refuses a full session token", async () => {
    const res = await get(`/exchange?code=${signToken(TEST_USER.id)}`);

    expect(res.status).toBe(401);
    expect(setCookieOf(res)).toBe("");
    expect(mocks.query).not.toHaveBeenCalled();
  });

  it("refuses an expired exchange token", async () => {
    const expired = jwt.sign(
      { id: TEST_USER.id, purpose: "oauth-exchange" },
      process.env.JWT_SECRET as string,
      { expiresIn: -10 },
    );

    const res = await get(`/exchange?code=${expired}`);

    expect(res.status).toBe(401);
    expect(res.body).toEqual({ error: "Invalid or expired code" });
  });

  it("refuses garbage", async () => {
    const res = await get("/exchange?code=not-a-token");

    expect(res.status).toBe(401);
    expect(setCookieOf(res)).toBe("");
  });

  it("returns 401 when the user no longer exists", async () => {
    mocks.query.mockResolvedValue({ rows: [] });

    const res = await get(`/exchange?code=${signExchangeToken(99)}`);

    expect(res.status).toBe(401);
    expect(res.body).toEqual({ error: "User not found" });
  });
});

describe("Google OAuth", () => {
  it("starts the flow with the profile and email scopes and no session", () => {
    const [strategy, options] = authenticateCalls[0];

    expect(strategy).toBe("google");
    expect(options).toEqual({ scope: ["profile", "email"], session: false });
  });

  it("sends failed logins back to the SPA with an error flag", () => {
    const [strategy, options] = authenticateCalls[1];

    expect(strategy).toBe("google");
    expect(options).toMatchObject({
      failureRedirect: "http://localhost:5173/?error=auth_failed",
      session: false,
    });
  });

  it("redirects to the SPA with a short-lived exchange token — and sets no cookie", async () => {
    mocks.oauthUser.current = { id: 7 };

    const res = await get("/google/secrets");

    expect(res.status).toBe(302);
    const location = new URL(res.headers.location);
    expect(`${location.origin}${location.pathname}`).toBe(
      "http://localhost:5173/auth/callback",
    );

    const code = location.searchParams.get("code")!;
    expect(verifyExchangeToken(code)).toEqual({ id: 7 });
    // The URL token must be useless as a session
    expect(() => verifyToken(code)).toThrow();
    expect(setCookieOf(res)).toBe("");
  });

  it("redirects to the failure URL when Google login fails", async () => {
    const res = await get("/google/secrets");

    expect(res.status).toBe(302);
    expect(res.headers.location).toBe("http://localhost:5173/?error=auth_failed");
  });
});

describe("GET /me", () => {
  it("returns 401 without a session", async () => {
    const res = await get("/me");

    expect(res.status).toBe(401);
  });

  it("returns only the public user fields", async () => {
    mocks.query.mockResolvedValue({
      rows: [{ ...TEST_USER, google_id: "secret-google-id", email_verified: true }],
    });

    const res = await get("/me").set("Cookie", authCookie());

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ user: TEST_USER });
  });
});

describe("POST /logout", () => {
  it("clears the session cookie", async () => {
    const res = await post("/logout");

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ message: "Logged out successfully" });
    const cookie = setCookieOf(res);
    expect(cookie).toMatch(/^token=;/);
    expect(cookie).toMatch(/Expires=Thu, 01 Jan 1970/);
  });

  it("clears the cookie with the same Secure/SameSite attributes in production", async () => {
    vi.stubEnv("NODE_ENV", "production");

    const res = await post("/logout");

    const cookie = setCookieOf(res);
    expect(cookie).toContain("Secure");
    expect(cookie).toContain("SameSite=None");
  });
});
