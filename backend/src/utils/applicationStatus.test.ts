import { describe, expect, it } from "vitest";

import { isApplicationStatus } from "./applicationStatus.js";

describe("isApplicationStatus", () => {
  it("accepts every status in the vocabulary", () => {
    expect(isApplicationStatus("Applied")).toBe(true);
    expect(isApplicationStatus("Online Assessment")).toBe(true);
    expect(isApplicationStatus("Withdrawn")).toBe(true);
  });

  it("rejects unknown strings and non-strings", () => {
    expect(isApplicationStatus("Saved")).toBe(false);
    expect(isApplicationStatus("")).toBe(false);
    expect(isApplicationStatus(null)).toBe(false);
    expect(isApplicationStatus(42)).toBe(false);
    expect(isApplicationStatus({ status: "Applied" })).toBe(false);
  });
});
