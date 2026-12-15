import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { makeApplication } from "@/test/factories";
import type { IAttentionSuggestion } from "@/utils/attention";

import { AttentionDialog } from "./AttentionDialog";

const suggestion = (
  kind: IAttentionSuggestion["kind"],
  id: number,
  status: IAttentionSuggestion["application"]["status"],
  days: number,
): IAttentionSuggestion => ({
  application: makeApplication({
    id,
    company_name: `Company ${id}`,
    status,
  }),
  kind,
  days,
});

const setup = (suggestions: IAttentionSuggestion[]) => {
  const handlers = {
    onClose: vi.fn(),
    onKeep: vi.fn(),
    onMoveToGhosted: vi.fn().mockResolvedValue(undefined),
    onFollowUp: vi.fn().mockResolvedValue(undefined),
    onEdit: vi.fn(),
    onDelete: vi.fn().mockResolvedValue(undefined),
  };
  render(<AttentionDialog open suggestions={suggestions} {...handlers} />);
  return handlers;
};

const row = (id: number) => screen.getByTestId(`attention-row-${id}`);

describe("AttentionDialog", () => {
  it("shows the count and only the actions for each suggestion type", () => {
    setup([
      suggestion("applied", 1, "Applied", 35),
      suggestion("stuck", 2, "Interview", 24),
      suggestion("offer", 3, "Offer", 9),
      suggestion("ghosted", 4, "Ghosted", 8),
    ]);

    expect(screen.getByRole("heading", { level: 2 })).toHaveTextContent(
      'Dashboard.Attention.title {"count":4}',
    );

    expect(
      within(row(1)).getByRole("button", {
        name: "Dashboard.Attention.moveToGhosted",
      }),
    ).toBeInTheDocument();
    expect(
      within(row(1)).queryByRole("button", {
        name: "Dashboard.Attention.followUp",
      }),
    ).not.toBeInTheDocument();

    expect(
      within(row(2)).getByRole("button", {
        name: "Dashboard.Attention.followUp",
      }),
    ).toBeInTheDocument();
    expect(
      within(row(2)).getByRole("button", {
        name: "Dashboard.Attention.moveToGhosted",
      }),
    ).toBeInTheDocument();

    expect(
      within(row(3)).getByRole("button", {
        name: "Dashboard.ApplicationsTab.editTooltip",
      }),
    ).toBeInTheDocument();
    expect(
      within(row(4)).getByRole("button", {
        name: "Dashboard.ApplicationsTab.delete",
      }),
    ).toBeInTheDocument();

    for (const id of [1, 2, 3, 4]) {
      expect(
        within(row(id)).getByRole("button", {
          name: "Dashboard.Attention.keep",
        }),
      ).toBeInTheDocument();
    }
  });

  it("runs the row actions and keep, close through the callbacks", async () => {
    const applied = suggestion("applied", 1, "Applied", 35);
    const stuck = suggestion("stuck", 2, "Interview", 24);
    const offer = suggestion("offer", 3, "Offer", 9);
    const ghosted = suggestion("ghosted", 4, "Ghosted", 8);
    const handlers = setup([applied, stuck, offer, ghosted]);

    fireEvent.click(
      within(row(1)).getByRole("button", {
        name: "Dashboard.Attention.moveToGhosted",
      }),
    );
    await waitFor(() =>
      expect(handlers.onMoveToGhosted).toHaveBeenCalledWith(
        applied.application,
      ),
    );

    fireEvent.click(
      within(row(2)).getByRole("button", {
        name: "Dashboard.Attention.followUp",
      }),
    );
    await waitFor(() =>
      expect(handlers.onFollowUp).toHaveBeenCalledWith(stuck.application),
    );

    fireEvent.click(
      within(row(3)).getByRole("button", {
        name: "Dashboard.ApplicationsTab.editTooltip",
      }),
    );
    expect(handlers.onEdit).toHaveBeenCalledWith(offer.application);

    fireEvent.click(
      within(row(4)).getByRole("button", {
        name: "Dashboard.ApplicationsTab.delete",
      }),
    );
    await waitFor(() =>
      expect(handlers.onDelete).toHaveBeenCalledWith(ghosted.application),
    );

    fireEvent.click(
      within(row(1)).getByRole("button", {
        name: "Dashboard.Attention.keep",
      }),
    );
    expect(handlers.onKeep).toHaveBeenCalledWith(applied.application);

    fireEvent.click(
      screen.getByRole("button", { name: "Dashboard.Attention.close" }),
    );
    expect(handlers.onClose).toHaveBeenCalled();
  });
});
