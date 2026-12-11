import { describe, expect, it } from "vitest";

import {
  APPLICATION_STATUSES,
  DEFAULT_VISIBLE_STATUSES,
} from "@/types/application.types";

import { defaultStatusLayout, statusLayoutView } from "./statusLayout";

describe("defaultStatusLayout", () => {
  it("lists every status in canonical order and shows the original eight", () => {
    const layout = defaultStatusLayout();

    expect(layout.map((entry) => entry.status)).toEqual([
      ...APPLICATION_STATUSES,
    ]);
    expect(
      layout.filter((entry) => entry.visible).map((entry) => entry.status),
    ).toEqual(DEFAULT_VISIBLE_STATUSES);
  });
});

describe("statusLayoutView", () => {
  it("shows every status in canonical order when there is no layout yet", () => {
    const view = statusLayoutView();

    expect(view.statusOrder).toEqual([...APPLICATION_STATUSES]);
    expect(view.hiddenStatuses.size).toBe(0);
  });

  it("keeps the user's order and marks the hidden statuses", () => {
    const view = statusLayoutView([
      { status: "Interview", visible: true },
      { status: "Applied", visible: false },
      { status: "Offer", visible: true },
    ]);

    expect(view.statusOrder).toEqual(["Interview", "Applied", "Offer"]);
    expect(view.hiddenStatuses).toEqual(new Set(["Applied"]));
  });
});
