import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { useApplicationsView } from "./useApplicationsView";

describe("useApplicationsView", () => {
  it("defaults to the table", () => {
    const { result } = renderHook(() => useApplicationsView());

    expect(result.current.view).toBe("table");
  });

  it("persists the board and reads it back on the next mount", () => {
    const first = renderHook(() => useApplicationsView());

    act(() => first.result.current.setView("board"));

    expect(localStorage.getItem("applications-view")).toBe("board");

    const second = renderHook(() => useApplicationsView());

    expect(second.result.current.view).toBe("board");
  });
});
