import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { ApplicationFormModal } from "./ApplicationFormModal";

const draft = { company_name: "Acme", job_title: "Dev", notes: "Athens" };
const submitName = "Dashboard.ApplicationsTab.addApplication";

const setup = () => {
  const onSubmit = vi.fn().mockResolvedValue(undefined);
  render(
    <ApplicationFormModal
      open
      onClose={vi.fn()}
      onSubmit={onSubmit}
      draft={draft}
      cvs={[]}
    />,
  );
  return onSubmit;
};

const submit = () =>
  fireEvent.click(screen.getByRole("button", { name: submitName }));

describe("ApplicationFormModal with a draft", () => {
  it("is pre-filled but cannot be saved without a status", () => {
    const onSubmit = setup();

    expect(screen.getByDisplayValue("Acme")).toBeInTheDocument();
    submit();

    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("saves the chosen status with a follow-up for interviews", async () => {
    const onSubmit = setup();

    fireEvent.click(
      screen.getByRole("button", {
        name: "Dashboard.ApplicationsTab.interview",
      }),
    );
    submit();

    await waitFor(() => expect(onSubmit).toHaveBeenCalled());
    expect(onSubmit.mock.calls[0][0]).toMatchObject({
      company_name: "Acme",
      status: "Interview",
      follow_up_date: expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/),
    });
  });
});
