import { describe, expect, it } from "vitest";

import { APPLICATION_STATUSES } from "../types/application.types.js";
import { defaultStatusLayout } from "./statusLayout.js";
import { validateStatusLayout } from "./validateStatusLayout.js";

describe("validateStatusLayout", () => {
  it("accepts the default layout", () => {
    expect(validateStatusLayout(defaultStatusLayout())).toBeNull();
  });

  it("accepts a partial layout", () => {
    expect(
      validateStatusLayout([{ status: "Applied", visible: true }]),
    ).toBeNull();
  });

  it("rejects a non-array", () => {
    expect(validateStatusLayout(null)).toBe("Invalid status layout");
    expect(validateStatusLayout({})).toBe("Invalid status layout");
  });

  it("rejects a status that is not in the enum", () => {
    expect(
      validateStatusLayout([{ status: "Saved", visible: true }]),
    ).toBe("Invalid status");
  });

  it("rejects a non-boolean visible flag", () => {
    expect(
      validateStatusLayout([{ status: "Applied", visible: "yes" }]),
    ).toBe("Invalid status layout");
  });

  it("rejects duplicates", () => {
    expect(
      validateStatusLayout([
        { status: "Applied", visible: true },
        { status: "Applied", visible: false },
      ]),
    ).toBe("Duplicate status");
  });

  it("rejects a layout with every status hidden", () => {
    expect(
      validateStatusLayout(
        APPLICATION_STATUSES.map((status) => ({
          status,
          visible: false,
        })),
      ),
    ).toBe("At least one status must be visible");
  });
});
