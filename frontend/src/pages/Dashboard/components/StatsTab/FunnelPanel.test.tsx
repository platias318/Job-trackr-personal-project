import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import type { IFunnel } from "@/utils/history";

import { FunnelPanel } from "./FunnelPanel";

const renderFunnel = (funnel: IFunnel) =>
  render(<FunnelPanel funnel={funnel} />);

describe("FunnelPanel", () => {
  it("renders one row per stage", () => {
    renderFunnel({ applied: 10, responded: 5, interview: 2, offer: 1 });

    expect(screen.getAllByTestId("funnel-row")).toHaveLength(4);
  });

  it("shows each count and the share of the previous stage", () => {
    renderFunnel({ applied: 10, responded: 5, interview: 2, offer: 1 });

    const rows = screen.getAllByTestId("funnel-row");
    expect(rows[0]).toHaveTextContent("10");
    expect(rows[1]).toHaveTextContent("5");
    expect(rows[1]).toHaveTextContent("50%");
    expect(rows[2]).toHaveTextContent("40%"); // 2 of 5
    expect(rows[3]).toHaveTextContent("50%"); // 1 of 2
  });

  it("shows 0% when a stage is empty but the previous one is not", () => {
    renderFunnel({ applied: 3, responded: 0, interview: 0, offer: 0 });

    const rows = screen.getAllByTestId("funnel-row");
    expect(rows[0]).not.toHaveTextContent("%");
    expect(rows[1]).toHaveTextContent("0%");
  });

  it("omits every share when nothing was applied", () => {
    renderFunnel({ applied: 0, responded: 0, interview: 0, offer: 0 });

    screen.getAllByTestId("funnel-row").forEach((row) => {
      expect(row).not.toHaveTextContent("%");
    });
  });
});
