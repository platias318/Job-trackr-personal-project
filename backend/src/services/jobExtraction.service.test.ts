import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  ExtractionBusyError,
  extractJobDraft,
} from "./jobExtraction.service.js";

const fetchMock = vi.fn();

const reply = (content: string, status = 200) =>
  new Response(JSON.stringify({ choices: [{ message: { content } }] }), {
    status,
  });

beforeEach(() => {
  vi.stubEnv("GROQ_API_KEY", "test-key");
  vi.stubGlobal("fetch", fetchMock);
});

describe("extractJobDraft", () => {
  it("maps the model's answer to form values", async () => {
    fetchMock.mockResolvedValue(
      reply(
        JSON.stringify({
          company_name: " Acme ",
          job_title: "Junior Developer",
          location: "Athens",
          work_mode: "Hybrid",
          salary: "",
        }),
      ),
    );

    await expect(extractJobDraft("advert")).resolves.toEqual({
      company_name: "Acme",
      job_title: "Junior Developer",
      notes: "Athens | Hybrid",
    });
  });

  it("only sends the start of a long advert", async () => {
    fetchMock.mockResolvedValue(reply("{}"));

    await extractJobDraft("a".repeat(10_000));

    const body = JSON.parse(fetchMock.mock.calls[0][1].body as string);
    expect(body.messages[1].content).toHaveLength(6_000);
  });

  it("reports a rate limit separately", async () => {
    fetchMock.mockResolvedValue(reply("", 429));

    await expect(extractJobDraft("advert")).rejects.toThrow(
      ExtractionBusyError,
    );
  });

  it.each([
    ["an error status", reply("", 500)],
    ["invalid JSON", reply("not json")],
  ])("rejects on %s", async (_, response) => {
    fetchMock.mockResolvedValue(response);

    await expect(extractJobDraft("advert")).rejects.toThrow();
  });

  it("does not call out without an API key", async () => {
    vi.stubEnv("GROQ_API_KEY", "");

    await expect(extractJobDraft("advert")).rejects.toThrow("GROQ_API_KEY");
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
