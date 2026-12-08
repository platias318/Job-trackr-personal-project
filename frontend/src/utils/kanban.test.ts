import { describe, expect, it } from "vitest";

import { makeApplication } from "@/test/factories";
import { APPLICATION_STATUSES } from "@/types/application.types";

import { groupByStatus, resolveDrop } from "./kanban";

describe("groupByStatus", () => {
  it("buckets every application by status, keeping the incoming order", () => {
    const groups = groupByStatus([
      makeApplication({ id: 1, status: "Applied" }),
      makeApplication({ id: 2, status: "Interview" }),
      makeApplication({ id: 3, status: "Applied" }),
    ]);

    expect(Object.keys(groups)).toEqual([...APPLICATION_STATUSES]);
    expect(groups.Applied.map((a) => a.id)).toEqual([1, 3]);
    expect(groups.Interview.map((a) => a.id)).toEqual([2]);
    expect(groups.Offer).toEqual([]);
  });
});

describe("resolveDrop", () => {
  const applications = [
    makeApplication({ id: 1, status: "Applied" }),
    makeApplication({ id: 2, status: "Interview" }),
  ];

  it("moves a card dropped on a different column", () => {
    expect(resolveDrop(1, "Offer", applications)).toEqual({
      id: 1,
      status: "Offer",
    });
  });

  it("uses the column of the card it was dropped on", () => {
    expect(resolveDrop(1, 2, applications)).toEqual({
      id: 1,
      status: "Interview",
    });
  });

  it("ignores a drop on the card's own column", () => {
    expect(resolveDrop(1, "Applied", applications)).toBeNull();
  });

  it("ignores a drop with no target or an unknown one", () => {
    expect(resolveDrop(1, null, applications)).toBeNull();
    expect(resolveDrop(99, "Offer", applications)).toBeNull();
    expect(resolveDrop(1, 99, applications)).toBeNull();
  });
});
