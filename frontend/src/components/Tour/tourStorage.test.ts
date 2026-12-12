import { describe, expect, it } from "vitest";

import {
  clearTourSnooze,
  hasSeenTour,
  isTourSnoozed,
  markTourSeen,
  snoozeTour,
} from "./tourStorage";

describe("tourStorage", () => {
  it("remembers a dismissal per user", () => {
    markTourSeen(7);

    expect(hasSeenTour(7)).toBe(true);
    expect(hasSeenTour(8)).toBe(false);
  });

  it("brings an un-ticked tour back at the next sign-in", () => {
    snoozeTour(7);

    expect(isTourSnoozed(7)).toBe(true);

    clearTourSnooze(7);

    expect(isTourSnoozed(7)).toBe(false);
  });
});
