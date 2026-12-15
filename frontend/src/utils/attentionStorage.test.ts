import { describe, expect, it } from "vitest";

import {
  getAttentionSnoozes,
  markAttentionPrompted,
  saveAttentionSnoozes,
  wasAttentionPromptedToday,
} from "./attentionStorage";

describe("attentionStorage", () => {
  it("remembers the daily prompt per user and day", () => {
    markAttentionPrompted(7, "2026-12-15");

    expect(wasAttentionPromptedToday(7, "2026-12-15")).toBe(true);
    expect(wasAttentionPromptedToday(7, "2026-12-16")).toBe(false);
    expect(wasAttentionPromptedToday(8, "2026-12-15")).toBe(false);
  });

  it("round-trips snoozes per user", () => {
    saveAttentionSnoozes(7, {
      "12": { status: "Applied", until: "2027-01-14" },
    });

    expect(getAttentionSnoozes(7)).toEqual({
      "12": { status: "Applied", until: "2027-01-14" },
    });
    expect(getAttentionSnoozes(8)).toEqual({});
  });

  it("treats corrupt stored snoozes as empty", () => {
    localStorage.setItem("attention-snoozes:7", "not json");
    expect(getAttentionSnoozes(7)).toEqual({});

    localStorage.setItem(
      "attention-snoozes:8",
      JSON.stringify({
        "1": { status: "Applied", until: "2027-01-14" },
        "2": { status: 42 },
      }),
    );
    expect(getAttentionSnoozes(8)).toEqual({
      "1": { status: "Applied", until: "2027-01-14" },
    });
  });
});
