import { describe, expect, it } from "vitest";

import { createRateLimiter } from "./rateLimit.js";

describe("createRateLimiter", () => {
  it("limits each user separately and resets after the window", () => {
    const allow = createRateLimiter(2, 1_000);

    expect([allow(1, 0), allow(1, 1), allow(1, 2)]).toEqual([
      true,
      true,
      false,
    ]);
    expect(allow(2, 2)).toBe(true);
    expect(allow(1, 1_000)).toBe(true);
  });
});
