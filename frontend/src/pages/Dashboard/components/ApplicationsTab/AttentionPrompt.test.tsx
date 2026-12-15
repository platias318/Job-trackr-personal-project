import { act, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { makeApplication } from "@/test/factories";
import { getAttentionSnoozes } from "@/utils/attentionStorage";
import { addDaysToDateString, todayString } from "@/utils/followUp";

import { AttentionPrompt } from "./AttentionPrompt";

const oldApplied = () =>
  makeApplication({
    id: 1,
    company_name: "Acme",
    status: "Applied",
    date_applied: `${addDaysToDateString(todayString(), -40)}T00:00:00.000Z`,
  });

const oldGhosted = () =>
  makeApplication({
    id: 1,
    company_name: "Acme",
    status: "Ghosted",
    updated_at: `${addDaysToDateString(todayString(), -10)}T09:00:00.000Z`,
  });

const handlers = () => ({
  onMoveToGhosted: vi.fn().mockResolvedValue(undefined),
  onFollowUp: vi.fn().mockResolvedValue(undefined),
  onEdit: vi.fn(),
  onDelete: vi.fn().mockResolvedValue(undefined),
});

describe("AttentionPrompt", () => {
  it("removes a row after a successful action and closes when empty", async () => {
    const app = oldApplied();
    const callbacks = handlers();
    render(
      <AttentionPrompt
        userId={3}
        applications={[app]}
        events={[]}
        {...callbacks}
      />,
    );

    expect(screen.getByTestId("attention-row-1")).toBeInTheDocument();

    await act(async () => {
      screen
        .getByRole("button", { name: "Dashboard.Attention.moveToGhosted" })
        .click();
    });

    expect(callbacks.onMoveToGhosted).toHaveBeenCalledWith(app);
    await waitFor(() =>
      expect(
        screen.queryByTestId("attention-row-1"),
      ).not.toBeInTheDocument(),
    );
  });

  it("keeps the row when an action fails", async () => {
    const app = oldGhosted();
    const callbacks = handlers();
    callbacks.onDelete.mockRejectedValue(new Error("network"));
    render(
      <AttentionPrompt
        userId={4}
        applications={[app]}
        events={[]}
        {...callbacks}
      />,
    );

    await act(async () => {
      screen
        .getByRole("button", { name: "Dashboard.ApplicationsTab.delete" })
        .click();
    });

    expect(callbacks.onDelete).toHaveBeenCalledWith(app);
    expect(screen.getByTestId("attention-row-1")).toBeInTheDocument();
  });

  it("snoozes and removes the row on Keep", async () => {
    const app = oldApplied();
    const callbacks = handlers();
    render(
      <AttentionPrompt
        userId={3}
        applications={[app]}
        events={[]}
        {...callbacks}
      />,
    );

    await act(async () => {
      screen
        .getByRole("button", { name: "Dashboard.Attention.keep" })
        .click();
    });

    expect(getAttentionSnoozes(3)["1"]).toMatchObject({
      status: "Applied",
      until: addDaysToDateString(todayString(), 30),
    });
    await waitFor(() =>
      expect(
        screen.queryByTestId("attention-row-1"),
      ).not.toBeInTheDocument(),
    );
  });

  it("dismisses the dialog and opens the edit form on Edit", async () => {
    const offer = makeApplication({
      id: 1,
      status: "Offer",
      updated_at: `${addDaysToDateString(todayString(), -9)}T09:00:00.000Z`,
    });
    const callbacks = handlers();
    render(
      <AttentionPrompt
        userId={5}
        applications={[offer]}
        events={[]}
        {...callbacks}
      />,
    );

    await act(async () => {
      screen
        .getByRole("button", {
          name: "Dashboard.ApplicationsTab.editTooltip",
        })
        .click();
    });

    expect(callbacks.onEdit).toHaveBeenCalledWith(offer);
    await waitFor(() =>
      expect(
        screen.queryByTestId("attention-row-1"),
      ).not.toBeInTheDocument(),
    );
  });
});
