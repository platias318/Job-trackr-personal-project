import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import {
  applicationService,
  ParseDescriptionError,
} from "@/services/application.service";
import type { ParseFailureCode } from "@/types/application.types";

import { PasteJobBar } from "./PasteJobBar";

vi.mock("@/services/application.service", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("@/services/application.service")>();
  return {
    ...actual,
    applicationService: {
      ...actual.applicationService,
      parseDescription: vi.fn(),
    },
  };
});

const parse = vi.mocked(applicationService.parseDescription);
const description = "Junior developer wanted at Acme in Athens. "
  .repeat(2)
  .trimEnd();
const fillButton = "Dashboard.ApplicationsTab.pasteJob.button";

const setup = (value: string = description) => {
  const onParsed = vi.fn();
  render(<PasteJobBar disabled={false} onParsed={onParsed} />);

  fireEvent.change(screen.getByRole("textbox"), { target: { value } });
  fireEvent.click(screen.getByRole("button", { name: fillButton }));

  return onParsed;
};

describe("PasteJobBar", () => {
  it("sends the trimmed text and hands the draft to the modal", async () => {
    const draft = { company_name: "Acme", job_title: "Dev", notes: "" };
    parse.mockResolvedValue(draft);

    const onParsed = setup(`  ${description}  `);

    await waitFor(() => expect(onParsed).toHaveBeenCalledWith(draft));
    expect(parse).toHaveBeenCalledWith(description);
    expect(screen.getByRole("textbox")).toHaveValue("");
  });

  it.each<ParseFailureCode>(["rate_limited", "ai_busy"])(
    "names the reason for %s",
    async (reason) => {
      const key = reason === "rate_limited" ? "rateLimited" : "busy";
      parse.mockRejectedValue(new ParseDescriptionError(reason));

      setup();

      expect(
        await screen.findByText(`Dashboard.ApplicationsTab.pasteJob.${key}`),
      ).toBeInTheDocument();
    },
  );

  it("falls back to the generic message for unknown failures", async () => {
    parse.mockRejectedValue(new ParseDescriptionError(null));

    setup();

    expect(
      await screen.findByText("Dashboard.ApplicationsTab.pasteJob.failed"),
    ).toBeInTheDocument();
  });

  it("keeps the text so a retry costs one click", async () => {
    parse.mockRejectedValue(new ParseDescriptionError("rate_limited"));

    setup();

    await screen.findByText(
      "Dashboard.ApplicationsTab.pasteJob.rateLimited",
    );
    expect(screen.getByRole("textbox")).toHaveValue(description);
  });
});
