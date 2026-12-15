import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { makeApplication } from "@/test/factories";

import { StatusCleanupDialog } from "./StatusCleanupDialog";

const rejectedApp = makeApplication({
  id: 5,
  company_name: "Acme",
  status: "Rejected",
});

describe("StatusCleanupDialog", () => {
  it("names the company and status and keeps the application on Keep", () => {
    const onKeep = vi.fn();
    render(
      <StatusCleanupDialog
        app={rejectedApp}
        onKeep={onKeep}
        onDelete={vi.fn()}
      />,
    );

    expect(
      screen.getByText("Dashboard.ApplicationsTab.StatusCleanupDialog.title"),
    ).toBeInTheDocument();
    const body = screen.getByText(
      /Dashboard.ApplicationsTab.StatusCleanupDialog.body/,
    );
    expect(body).toHaveTextContent("Acme");
    expect(body).toHaveTextContent("Dashboard.ApplicationsTab.rejected");

    fireEvent.click(
      screen.getByRole("button", {
        name: "Dashboard.ApplicationsTab.StatusCleanupDialog.keep",
      }),
    );
    expect(onKeep).toHaveBeenCalled();
  });

  it("deletes immediately without another confirmation", async () => {
    const onDelete = vi.fn().mockResolvedValue(undefined);
    render(
      <StatusCleanupDialog
        app={rejectedApp}
        onKeep={vi.fn()}
        onDelete={onDelete}
      />,
    );

    fireEvent.click(
      screen.getByRole("button", { name: "Dashboard.ApplicationsTab.delete" }),
    );

    await waitFor(() => expect(onDelete).toHaveBeenCalledWith(5));
  });
});
