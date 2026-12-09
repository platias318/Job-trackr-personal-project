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

  it("shows each count and no percentage", () => {
    renderFunnel({ applied: 10, responded: 5, interview: 2, offer: 1 });

    const rows = screen.getAllByTestId("funnel-row");
    expect(rows[0]).toHaveTextContent("10");
    expect(rows[1]).toHaveTextContent("5");
    expect(rows[2]).toHaveTextContent("2");
    expect(rows[3]).toHaveTextContent("1");
    rows.forEach((row) => expect(row).not.toHaveTextContent("%"));
  });

  it("still renders the counts when every stage is empty", () => {
    renderFunnel({ applied: 0, responded: 0, interview: 0, offer: 0 });

    expect(screen.getAllByTestId("funnel-row")).toHaveLength(4);
  });
});
