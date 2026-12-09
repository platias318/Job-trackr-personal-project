import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import type { IMonthBucket } from "@/utils/history";

import { StatusOverTimePanel } from "./StatusOverTimePanel";

const bucket = (
  month: string,
  counts: Partial<IMonthBucket["counts"]>,
): IMonthBucket => {
  const full = {
    Applied: 0,
    Interview: 0,
    "Technical Test": 0,
    Offer: 0,
    Accepted: 0,
    Rejected: 0,
    Ghosted: 0,
    Withdrawn: 0,
    ...counts,
  };
  return {
    month,
    counts: full,
    total: Object.values(full).reduce((sum, n) => sum + n, 0),
  };
};

describe("StatusOverTimePanel", () => {
  it("renders one column per month", () => {
    render(
      <StatusOverTimePanel
        buckets={[
          bucket("2026-09", { Applied: 1 }),
          bucket("2026-10", { Rejected: 1 }),
        ]}
      />,
    );

    expect(screen.getAllByTestId("month-column")).toHaveLength(2);
  });

  it("shows a month's total above the stack", () => {
    render(
      <StatusOverTimePanel
        buckets={[bucket("2026-10", { Rejected: 2, Interview: 1 })]}
      />,
    );

    expect(screen.getByTestId("month-column")).toHaveTextContent("3");
  });

  it("explains when there is nothing to plot", () => {
    render(<StatusOverTimePanel buckets={[bucket("2026-10", {})]} />);

    expect(
      screen.getByText("Dashboard.stats.monthsEmpty"),
    ).toBeInTheDocument();
    expect(screen.queryAllByTestId("month-column")).toHaveLength(0);
  });
});
