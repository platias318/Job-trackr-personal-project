import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { authCookie, createTestApp, TEST_USER } from "../test/helpers.js";
import { MAX_CVS } from "../types/cv.types.js";

const mocks = vi.hoisted(() => ({
  poolQuery: vi.fn(),
  put: vi.fn(),
  del: vi.fn(),
  getCVsByUser: vi.fn(),
  getCVCount: vi.fn(),
  createCV: vi.fn(),
  updateCV: vi.fn(),
  replaceCVFile: vi.fn(),
  deleteCV: vi.fn(),
}));

vi.mock("../config/db.js", () => ({
  pool: { query: mocks.poolQuery },
  withTransaction: vi.fn(),
  lockUserResource: vi.fn(),
  USER_LOCK: { applications: 1, cvs: 2 },
}));
vi.mock("@vercel/blob", () => ({ put: mocks.put, del: mocks.del }));
vi.mock("../services/cv.service.js", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../services/cv.service.js")>()),
  getCVsByUser: mocks.getCVsByUser,
  getCVCount: mocks.getCVCount,
  createCV: mocks.createCV,
  updateCV: mocks.updateCV,
  replaceCVFile: mocks.replaceCVFile,
  deleteCV: mocks.deleteCV,
}));

import { CVLimitError } from "../services/cv.service.js";
import router from "./cv.routes.js";

const app = createTestApp("/api/cvs", router);

const BLOB_URL = "https://blob.test/cvs/abc/cv.pdf";
const OLD_BLOB_URL = "https://blob.test/cvs/old/cv.pdf";
const THREE_MB = 3 * 1024 * 1024;

const pdfBytes = (size = 64) =>
  Buffer.concat([Buffer.from("%PDF-1.4\n"), Buffer.alloc(size, 32)]);

const upload = (
  fields: Record<string, string> = { name: "My CV" },
  file: { content: Buffer; filename: string; contentType: string } | null = {
    content: pdfBytes(),
    filename: "cv.pdf",
    contentType: "application/pdf",
  },
) => {
  const req = request(app).post("/api/cvs").set("Cookie", authCookie());
  for (const [key, value] of Object.entries(fields)) req.field(key, value);
  if (file) {
    req.attach("file", file.content, {
      filename: file.filename,
      contentType: file.contentType,
    });
  }
  return req;
};

beforeEach(() => {
  mocks.poolQuery.mockResolvedValue({ rows: [TEST_USER] }); // auth middleware lookup
  mocks.getCVCount.mockResolvedValue(0);
  mocks.put.mockResolvedValue({ url: BLOB_URL });
  mocks.del.mockResolvedValue(undefined);
  mocks.createCV.mockImplementation(async (_userId, data) => ({ id: 1, ...data }));
});

describe("authentication", () => {
  it.each([
    ["get", "/api/cvs"],
    ["post", "/api/cvs"],
    ["put", "/api/cvs/1"],
    ["put", "/api/cvs/1/file"],
    ["delete", "/api/cvs/1"],
  ] as const)("%s %s requires a session", async (method, url) => {
    const res = await request(app)[method](url);

    expect(res.status).toBe(401);
    expect(mocks.put).not.toHaveBeenCalled();
    expect(mocks.createCV).not.toHaveBeenCalled();
    expect(mocks.updateCV).not.toHaveBeenCalled();
    expect(mocks.replaceCVFile).not.toHaveBeenCalled();
    expect(mocks.deleteCV).not.toHaveBeenCalled();
  });
});

describe("GET /api/cvs", () => {
  it("lists the signed-in user's CVs", async () => {
    mocks.getCVsByUser.mockResolvedValue([{ id: 1 }]);

    const res = await request(app).get("/api/cvs").set("Cookie", authCookie());

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ cvs: [{ id: 1 }] });
    expect(mocks.getCVsByUser).toHaveBeenCalledWith(TEST_USER.id);
  });

  it("returns 500 when the service fails", async () => {
    mocks.getCVsByUser.mockRejectedValue(new Error("db"));

    const res = await request(app).get("/api/cvs").set("Cookie", authCookie());

    expect(res.status).toBe(500);
  });
});

describe("POST /api/cvs — success", () => {
  it("stores the file, saves the CV and returns 201", async () => {
    const res = await upload({
      name: "My CV",
      version_label: "v2",
      notes: "tailored",
      is_default: "true",
    });

    expect(res.status).toBe(201);
    expect(res.body.cv).toMatchObject({
      kind: "resume",
      name: "My CV",
      version_label: "v2",
      notes: "tailored",
      is_default: true,
      file_url: BLOB_URL,
    });
    expect(mocks.createCV).toHaveBeenCalledWith(TEST_USER.id, {
      kind: "resume",
      name: "My CV",
      version_label: "v2",
      notes: "tailored",
      is_default: true,
      file_url: BLOB_URL,
    });
  });

  it("uploads the original bytes to an unguessable, sanitised path", async () => {
    const content = pdfBytes(500);

    await upload({ name: "x" }, { content, filename: "My Résumé 2026.pdf", contentType: "application/pdf" });

    const [path, body, options] = mocks.put.mock.calls[0];
    expect(path).toMatch(
      /^cvs\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\/[A-Za-z0-9._-]+\.pdf$/,
    );
    // The user id must not be a path segment. (Checking for "7/" as a plain
    // substring would fail whenever the random UUID happens to end in 7.)
    expect(path.split("/")).not.toContain(String(TEST_USER.id));
    expect(Buffer.compare(body, content)).toBe(0);
    expect(options).toMatchObject({
      access: "public",
      contentType: "application/pdf",
      addRandomSuffix: false,
      token: process.env.BLOB_READ_WRITE_TOKEN,
    });
  });

  // Regression: multipart sends is_default as the *string* "true"
  it.each([
    ["true", true],
    ["false", false],
    ["TRUE", false],
    ["1", false],
  ])("reads the multipart is_default field %j as %s", async (value, expected) => {
    await upload({ name: "x", is_default: value });

    expect(mocks.createCV.mock.calls[0][1].is_default).toBe(expected);
  });

  it("defaults is_default to false and optional fields to null", async () => {
    await upload({ name: "x" });

    expect(mocks.createCV.mock.calls[0][1]).toMatchObject({
      is_default: false,
      version_label: null,
      notes: null,
    });
  });

  it.each(["cover_letter", "reference"])("stores the %s kind", async (kind) => {
    await upload({ name: "Doc", kind });

    expect(mocks.createCV.mock.calls[0][1]).toMatchObject({ kind });
  });

  it("never marks a reference letter as the default", async () => {
    await upload({ name: "Ref", kind: "reference", is_default: "true" });

    expect(mocks.createCV.mock.calls[0][1]).toMatchObject({
      kind: "reference",
      is_default: false,
    });
  });

  it("trims the name and optional fields; blank optionals become null", async () => {
    await upload({ name: "  Spaced  ", version_label: "   ", notes: " note " });

    expect(mocks.createCV.mock.calls[0][1]).toMatchObject({
      name: "Spaced",
      version_label: null,
      notes: "note",
    });
  });

  // The upload library treats the size limit as exclusive, which matches the
  // "must be smaller than 3 MB" message: the largest accepted file is 3 MB - 1 byte.
  it("accepts a file one byte under 3 MB", async () => {
    const content = Buffer.concat([
      Buffer.from("%PDF-"),
      Buffer.alloc(THREE_MB - 1 - 5),
    ]);
    expect(content.length).toBe(THREE_MB - 1);

    const res = await upload({ name: "x" }, { content, filename: "cv.pdf", contentType: "application/pdf" });

    expect(res.status).toBe(201);
  });

  it("rejects a file of exactly 3 MB (the limit is exclusive)", async () => {
    const content = Buffer.concat([
      Buffer.from("%PDF-"),
      Buffer.alloc(THREE_MB - 5),
    ]);
    expect(content.length).toBe(THREE_MB);

    const res = await upload({ name: "x" }, { content, filename: "cv.pdf", contentType: "application/pdf" });

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: "The PDF must be smaller than 3 MB" });
  });
});

describe("POST /api/cvs — rejected uploads", () => {
  it.each([
    ["a missing name", {}, "Name is required"],
    ["a blank name", { name: "   " }, "Name is required"],
  ])("rejects %s", async (_label, fields, error) => {
    const res = await upload(fields);

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error });
    expect(mocks.put).not.toHaveBeenCalled();
  });

  it("rejects a request without a file", async () => {
    const res = await upload({ name: "x" }, null);

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: "A PDF file is required" });
    expect(mocks.put).not.toHaveBeenCalled();
  });

  it("rejects a non-PDF mimetype with a 400 JSON error (not a 500 HTML page)", async () => {
    const res = await upload(
      { name: "x" },
      { content: Buffer.from("hello"), filename: "a.txt", contentType: "text/plain" },
    );

    expect(res.status).toBe(400);
    expect(res.headers["content-type"]).toMatch(/json/);
    expect(res.body).toEqual({ error: "Only PDF files are allowed" });
    expect(mocks.put).not.toHaveBeenCalled();
  });

  it("rejects a file that claims to be a PDF but is not (checks the real bytes)", async () => {
    const res = await upload(
      { name: "x" },
      { content: Buffer.from("definitely not a pdf"), filename: "cv.pdf", contentType: "application/pdf" },
    );

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: "Only PDF files are allowed" });
    expect(mocks.put).not.toHaveBeenCalled();
  });

  it("rejects a file over 3 MB with a clear 400 JSON error", async () => {
    const content = Buffer.concat([Buffer.from("%PDF-"), Buffer.alloc(THREE_MB)]);

    const res = await upload({ name: "x" }, { content, filename: "cv.pdf", contentType: "application/pdf" });

    expect(res.status).toBe(400);
    expect(res.headers["content-type"]).toMatch(/json/);
    expect(res.body).toEqual({ error: "The PDF must be smaller than 3 MB" });
    expect(mocks.put).not.toHaveBeenCalled();
  });

  it("rejects an unknown document type before uploading anything", async () => {
    const res = await upload({ name: "x", kind: "certificate" });

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: "Invalid document type" });
    expect(mocks.put).not.toHaveBeenCalled();
  });

  it("does not upload anything when the user is already at the document limit", async () => {
    mocks.getCVCount.mockResolvedValue(MAX_CVS);

    const res = await upload();

    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(new RegExp(`maximum of ${MAX_CVS} documents`));
    expect(mocks.put).not.toHaveBeenCalled();
    expect(mocks.createCV).not.toHaveBeenCalled();
  });
});

describe("POST /api/cvs — failures after the file is stored", () => {
  it("deletes the uploaded file and returns 400 when a parallel request hit the limit", async () => {
    mocks.createCV.mockRejectedValue(new CVLimitError());

    const res = await upload();

    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/maximum of/);
    expect(mocks.del).toHaveBeenCalledWith(BLOB_URL, {
      token: process.env.BLOB_READ_WRITE_TOKEN,
    });
  });

  it("deletes the uploaded file and returns 500 on any other database error", async () => {
    mocks.createCV.mockRejectedValue(new Error("db down"));

    const res = await upload();

    expect(res.status).toBe(500);
    expect(res.body).toEqual({ error: "Failed to upload CV" });
    expect(mocks.del).toHaveBeenCalledWith(BLOB_URL, expect.anything());
  });

  it("still reports the real error if cleaning up the file also fails", async () => {
    mocks.createCV.mockRejectedValue(new CVLimitError());
    mocks.del.mockRejectedValue(new Error("blob unavailable"));

    const res = await upload();

    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/maximum of/);
  });

  it("returns 500 without saving a CV when the storage upload fails", async () => {
    mocks.put.mockRejectedValue(new Error("blob down"));

    const res = await upload();

    expect(res.status).toBe(500);
    expect(mocks.createCV).not.toHaveBeenCalled();
    expect(mocks.del).not.toHaveBeenCalled();
  });
});

describe("PUT /api/cvs/:id", () => {
  const put = (id: string, body: object = { name: "Renamed" }) =>
    request(app).put(`/api/cvs/${id}`).set("Cookie", authCookie()).send(body);

  it("updates the CV's metadata", async () => {
    mocks.updateCV.mockResolvedValue({ id: 3, name: "Renamed" });

    const res = await put("3", { name: "Renamed", is_default: true });

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ cv: { id: 3, name: "Renamed" } });
    expect(mocks.updateCV).toHaveBeenCalledWith(3, TEST_USER.id, {
      name: "Renamed",
      version_label: undefined,
      notes: undefined,
      is_default: true,
    });
  });

  it.each(["abc", "12abc", "0", "-1"])("rejects the id %j with 400", async (id) => {
    const res = await put(id);

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: "Invalid id" });
    expect(mocks.updateCV).not.toHaveBeenCalled();
  });

  it("returns 404 when the CV does not exist or is not the user's", async () => {
    mocks.updateCV.mockResolvedValue(null);

    const res = await put("3");

    expect(res.status).toBe(404);
    expect(res.body).toEqual({ error: "CV not found" });
  });

  it("returns 500 when the service fails", async () => {
    mocks.updateCV.mockRejectedValue(new Error("db"));

    const res = await put("3");

    expect(res.status).toBe(500);
  });
});

describe("PUT /api/cvs/:id/file", () => {
  const replace = (
    id: string,
    file: { content: Buffer; filename: string; contentType: string } | null = {
      content: pdfBytes(),
      filename: "new.pdf",
      contentType: "application/pdf",
    },
  ) => {
    const req = request(app)
      .put(`/api/cvs/${id}/file`)
      .set("Cookie", authCookie());
    if (file) {
      req.attach("file", file.content, {
        filename: file.filename,
        contentType: file.contentType,
      });
    }
    return req;
  };

  beforeEach(() => {
    mocks.replaceCVFile.mockResolvedValue({
      cv: { id: 3, file_url: BLOB_URL },
      previousFileUrl: OLD_BLOB_URL,
    });
  });

  it("swaps the PDF in place and deletes the replaced blob", async () => {
    const res = await replace("3");

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ cv: { id: 3, file_url: BLOB_URL } });
    expect(mocks.replaceCVFile).toHaveBeenCalledWith(
      3,
      TEST_USER.id,
      BLOB_URL,
    );
    expect(mocks.del).toHaveBeenCalledTimes(1);
    expect(mocks.del).toHaveBeenCalledWith(OLD_BLOB_URL, {
      token: process.env.BLOB_READ_WRITE_TOKEN,
    });
  });

  it("skips storage deletion when the document had no stored file", async () => {
    mocks.replaceCVFile.mockResolvedValue({
      cv: { id: 3, file_url: BLOB_URL },
      previousFileUrl: null,
    });

    const res = await replace("3");

    expect(res.status).toBe(200);
    expect(mocks.del).not.toHaveBeenCalled();
  });

  it("removes the newly uploaded file when the document is not the user's", async () => {
    mocks.replaceCVFile.mockResolvedValue(null);

    const res = await replace("3");

    expect(res.status).toBe(404);
    expect(res.body).toEqual({ error: "CV not found" });
    expect(mocks.del).toHaveBeenCalledWith(BLOB_URL, expect.anything());
  });

  it.each(["abc", "12abc", "0", "-1"])(
    "rejects the id %j with 400 without uploading",
    async (id) => {
      const res = await replace(id);

      expect(res.status).toBe(400);
      expect(res.body).toEqual({ error: "Invalid id" });
      expect(mocks.put).not.toHaveBeenCalled();
      expect(mocks.replaceCVFile).not.toHaveBeenCalled();
    },
  );

  it("rejects a request without a file", async () => {
    const res = await replace("3", null);

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: "A PDF file is required" });
    expect(mocks.put).not.toHaveBeenCalled();
  });

  it("rejects bytes that are not a real PDF", async () => {
    const res = await replace("3", {
      content: Buffer.from("fluffy"),
      filename: "cv.pdf",
      contentType: "application/pdf",
    });

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: "Only PDF files are allowed" });
    expect(mocks.put).not.toHaveBeenCalled();
  });

  it("deletes the new blob when the database update fails", async () => {
    mocks.replaceCVFile.mockRejectedValue(new Error("db down"));

    const res = await replace("3");

    expect(res.status).toBe(500);
    expect(res.body).toEqual({ error: "Failed to replace CV file" });
    expect(mocks.del).toHaveBeenCalledTimes(1);
    expect(mocks.del).toHaveBeenCalledWith(BLOB_URL, expect.anything());
  });

  it("still returns the updated document when deleting the old blob fails", async () => {
    mocks.del.mockRejectedValue(new Error("blob unavailable"));

    const res = await replace("3");

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ cv: { id: 3, file_url: BLOB_URL } });
  });

  it("returns 500 and saves nothing when the storage upload fails", async () => {
    mocks.put.mockRejectedValue(new Error("blob down"));

    const res = await replace("3");

    expect(res.status).toBe(500);
    expect(mocks.replaceCVFile).not.toHaveBeenCalled();
    expect(mocks.del).not.toHaveBeenCalled();
  });
});

describe("DELETE /api/cvs/:id", () => {
  const remove = (id: string) =>
    request(app).delete(`/api/cvs/${id}`).set("Cookie", authCookie());

  it("deletes the row and then the stored file", async () => {
    mocks.deleteCV.mockResolvedValue({ deleted: true, fileUrl: BLOB_URL });

    const res = await remove("3");

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ message: "CV deleted" });
    expect(mocks.deleteCV).toHaveBeenCalledWith(3, TEST_USER.id);
    expect(mocks.del).toHaveBeenCalledWith(BLOB_URL, {
      token: process.env.BLOB_READ_WRITE_TOKEN,
    });
  });

  it("skips storage deletion when the CV had no file", async () => {
    mocks.deleteCV.mockResolvedValue({ deleted: true, fileUrl: null });

    const res = await remove("3");

    expect(res.status).toBe(200);
    expect(mocks.del).not.toHaveBeenCalled();
  });

  it("returns 404 and deletes no file when the CV was not found", async () => {
    mocks.deleteCV.mockResolvedValue({ deleted: false, fileUrl: null });

    const res = await remove("3");

    expect(res.status).toBe(404);
    expect(res.body).toEqual({ error: "CV not found" });
    expect(mocks.del).not.toHaveBeenCalled();
  });

  it("rejects an invalid id with 400", async () => {
    const res = await remove("12abc");

    expect(res.status).toBe(400);
    expect(mocks.deleteCV).not.toHaveBeenCalled();
  });

  it("returns 500 when the service fails", async () => {
    mocks.deleteCV.mockRejectedValue(new Error("db"));

    const res = await remove("3");

    expect(res.status).toBe(500);
  });
});
