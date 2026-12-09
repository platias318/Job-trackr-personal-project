import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { RepeatCompaniesPanel } from "./RepeatCompaniesPanel";

describe("RepeatCompaniesPanel", () => {
  it("lists companies with how many applications and interviews", () => {
    render(
      <RepeatCompaniesPanel
        rows={[{ name: "Acme", count: 3, interviews: 1 }]}
      />,
    );

    const row = screen.getByTestId("repeat-row");
    expect(row).toHaveTextContent("Acme");
    expect(row).toHaveTextContent('"count":3');
    expect(row).toHaveTextContent('"count":1');
  });

  it("renders nothing but the panel when there are no repeats", () => {
    render(<RepeatCompaniesPanel rows={[]} />);

    expect(screen.queryByTestId("repeat-row")).toBeNull();
  });
});
