import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { makeApplication } from "@/test/factories";
import type { IStaleApplication } from "@/utils/history";

import { StalePanel } from "./StalePanel";

const stale = (id: number, days: number): IStaleApplication => ({
  application: makeApplication({ id, company_name: `Company ${id}` }),
  days,
  enteredAt: "2026-10-01",
});

describe("StalePanel", () => {
  it("lists the company and how long it has been stuck", () => {
    render(<StalePanel rows={[stale(1, 48)]} />);

    expect(screen.getByText("Company 1")).toBeInTheDocument();
    expect(screen.getByTestId("stale-row")).toHaveTextContent("48");
  });

  it("shows at most five and counts the rest", () => {
    const rows = Array.from({ length: 7 }, (_, i) => stale(i + 1, 30 + i));

    render(<StalePanel rows={rows} />);

    expect(screen.getAllByTestId("stale-row")).toHaveLength(5);
    expect(
      screen.getByText(/Dashboard.stats.staleMore/),
    ).toHaveTextContent('"count":2');
  });

  it("reassures when nothing is stale", () => {
    render(<StalePanel rows={[]} />);

    expect(
      screen.getByText("Dashboard.stats.staleEmpty"),
    ).toBeInTheDocument();
  });
});
