import { fireEvent, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { TourContext } from "@/context/TourContext";
import { renderWithProviders } from "@/test/renderWithProviders";

import { AccountMenu } from "./AccountMenu";

const TEST_USER = { id: 7, email: "user@example.com", name: "Test User" };

class ResizeObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
}

vi.stubGlobal("ResizeObserver", ResizeObserverStub);

describe("AccountMenu", () => {
  it("replays the tour from the account menu", () => {
    const start = vi.fn();

    renderWithProviders(
      <TourContext value={{ isActive: false, start, markReady: vi.fn() }}>
        <AccountMenu />
      </TourContext>,
      { auth: { user: TEST_USER, isUserAuthenticated: true } },
    );

    fireEvent.click(screen.getByRole("button", { name: "Account.label" }));
    fireEvent.click(screen.getByText("Account.howItWorks"));

    expect(start).toHaveBeenCalled();
  });
});
