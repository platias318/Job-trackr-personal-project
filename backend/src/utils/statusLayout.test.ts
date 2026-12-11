import { describe, expect, it } from "vitest";

import {
  APPLICATION_STATUSES,
  DEFAULT_VISIBLE_STATUSES,
  type StatusLayoutEntry,
} from "../types/application.types.js";
import { defaultStatusLayout, mergeStatusLayout } from "./statusLayout.js";

const visibleOf = (layout: StatusLayoutEntry[]) =>
  layout.filter((entry) => entry.visible).map((entry) => entry.status);

describe("defaultStatusLayout", () => {
  it("shows the original eight in canonical order and hides the rest", () => {
    const layout = defaultStatusLayout();

    expect(layout.map((entry) => entry.status)).toEqual([
      ...APPLICATION_STATUSES,
    ]);
    expect(visibleOf(layout)).toEqual(DEFAULT_VISIBLE_STATUSES);
  });
});

describe("mergeStatusLayout", () => {
  it("falls back to the default for a missing layout", () => {
    expect(mergeStatusLayout(null)).toEqual(defaultStatusLayout());
    expect(mergeStatusLayout(undefined)).toEqual(defaultStatusLayout());
    expect(mergeStatusLayout("nope")).toEqual(defaultStatusLayout());
  });

  it("keeps the stored order, including hidden entries", () => {
    const stored = defaultStatusLayout()
      .slice()
      .reverse();

    expect(mergeStatusLayout(stored).map((entry) => entry.status)).toEqual(
      stored.map((entry) => entry.status),
    );
  });

  it("appends statuses that are unknown to the stored layout as hidden", () => {
    const stored = [
      { status: "Applied", visible: true },
      { status: "Interview", visible: true },
    ];

    const merged = mergeStatusLayout(stored);

    expect(merged.slice(0, 2)).toEqual(stored);
    expect(merged).toHaveLength(APPLICATION_STATUSES.length);
    expect(
      merged.slice(2).every((entry) => entry.visible === false),
    ).toBe(true);
  });

  it("drops unknown statuses, duplicates and malformed entries", () => {
    const merged = mergeStatusLayout([
      { status: "Applied", visible: true },
      { status: "Applied", visible: false },
      { status: "Nope", visible: true },
      { status: 42, visible: true },
      null,
      { status: "Interview", visible: "yes" },
    ]);

    expect(merged.map((entry) => entry.status)).toEqual([
      "Applied",
      ...APPLICATION_STATUSES.filter((status) => status !== "Applied"),
    ]);
    expect(merged.find((entry) => entry.status === "Applied")?.visible).toBe(
      true,
    );
  });

  it("returns the default when every entry is hidden", () => {
    const hidden = APPLICATION_STATUSES.map((status) => ({
      status,
      visible: false,
    }));

    expect(mergeStatusLayout(hidden)).toEqual(defaultStatusLayout());
  });
});

