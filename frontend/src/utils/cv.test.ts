import { describe, expect, it } from "vitest";

import { makeCV } from "@/test/factories";

import { buildCvNameMap, cvDisplayName, resumesOf } from "./cv";

describe("resumesOf", () => {
  it("keeps resumes and drops the other kinds", () => {
    const documents = [
      makeCV({ id: 1 }),
      makeCV({ id: 2, kind: "cover_letter" }),
      makeCV({ id: 3, kind: "reference" }),
    ];

    expect(resumesOf(documents).map((cv) => cv.id)).toEqual([1]);
  });

  it("returns an empty list when the user only has other kinds", () => {
    expect(resumesOf([makeCV({ kind: "cover_letter" })])).toEqual([]);
  });
});

describe("cvDisplayName / buildCvNameMap", () => {
  it("appends the label only when there is one", () => {
    expect(
      cvDisplayName(makeCV({ name: "Frontend", version_label: "v2" })),
    ).toBe("Frontend (v2)");
    expect(cvDisplayName(makeCV({ name: "Frontend" }))).toBe("Frontend");
  });

  it("maps ids to the names shown in the applications tab", () => {
    const map = buildCvNameMap([
      makeCV({ id: 5, name: "A" }),
      makeCV({ id: 6, name: "B", version_label: "v3" }),
    ]);

    expect(map.get(5)).toBe("A");
    expect(map.get(6)).toBe("B (v3)");
  });
});
