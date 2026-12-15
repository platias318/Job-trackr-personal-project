import { describe, expect, it } from "vitest";

import { makeApplication, makeEvent } from "@/test/factories";
import type { ApplicationStatus } from "@/types/application.types";

import {
  APPLIED_GHOST_DAYS,
  ATTENTION_SNOOZE_DAYS,
  computeAttentionSuggestions,
  GHOSTED_DELETE_DAYS,
  OFFER_OUTCOME_DAYS,
  STUCK_STAGE_DAYS,
} from "./attention";
import { addDaysToDateString } from "./followUp";

const TODAY = "2026-12-15";

const appAt = (
  status: ApplicationStatus,
  since: string,
  extra: Parameters<typeof makeApplication>[0] = {},
) =>
  makeApplication({
    status,
    date_applied: `${since}T00:00:00.000Z`,
    updated_at: `${since}T09:00:00.000Z`,
    ...extra,
  });

const enteredEvent = (applicationId: number, status: ApplicationStatus, at: string) =>
  makeEvent({
    application_id: applicationId,
    from_status: "Applied",
    to_status: status,
    event_type: "status_changed",
    created_at: `${at}T09:00:00.000Z`,
  });

describe("thresholds", () => {
  it("requires 30 days in Applied, measured from date_applied", () => {
    const early = appAt("Applied", "2026-11-16"); // 29 days
    const due = appAt("Applied", "2026-11-15"); // 30 days

    expect(computeAttentionSuggestions([early], [], TODAY)).toEqual([]);
    expect(computeAttentionSuggestions([due], [], TODAY)).toEqual([
      { application: due, kind: "applied", days: APPLIED_GHOST_DAYS },
    ]);
  });

  it.each([
    ["Online Assessment", STUCK_STAGE_DAYS],
    ["Phone Screen", STUCK_STAGE_DAYS],
    ["Technical Test", STUCK_STAGE_DAYS],
    ["Interview", STUCK_STAGE_DAYS],
    ["Final Interview", STUCK_STAGE_DAYS],
    ["Offer", OFFER_OUTCOME_DAYS],
    ["Negotiation", OFFER_OUTCOME_DAYS],
    ["Ghosted", GHOSTED_DELETE_DAYS],
  ] as const)("requires %i to be %i+ days in its stage", (status, threshold) => {
    const id = 1;
    const onDayBefore = addDaysToDateString(TODAY, -(threshold - 1));
    const onThreshold = addDaysToDateString(TODAY, -threshold);
    const early = appAt(status, "2026-01-01", { id });
    const due = appAt(status, "2026-01-01", { id: 2 });

    const earlyEvents = [enteredEvent(id, status, onDayBefore)];
    const dueEvents = [enteredEvent(2, status, onThreshold)];

    expect(computeAttentionSuggestions([early], earlyEvents, TODAY)).toEqual([]);
    const [suggestion] = computeAttentionSuggestions(
      [due],
      dueEvents,
      TODAY,
    );
    expect(suggestion).toMatchObject({
      application: due,
      days: threshold,
    });
  });

  it("ignores closed outcomes and statuses without prompts", () => {
    const apps = (
      ["Accepted", "Rejected", "Declined", "Withdrawn"] as ApplicationStatus[]
    ).map((status, index) =>
      appAt(status, "2026-01-01", { id: index + 1 }),
    );

    expect(computeAttentionSuggestions(apps, [], TODAY)).toEqual([]);
  });
});

describe("status entry date", () => {
  it("uses the latest entry into the current status, not later edits", () => {
    const app = appAt("Interview", "2026-01-01", {
      updated_at: "2026-12-15T09:00:00.000Z",
    });
    const earlyEntry = enteredEvent(app.id, "Interview", "2026-11-01"); // 44 days
    const reEntry = enteredEvent(app.id, "Interview", "2026-12-10"); // 5 days

    // Re-entering recently clears the old stale interval even though the
    // original entry was long ago.
    expect(
      computeAttentionSuggestions([app], [earlyEntry, reEntry], TODAY),
    ).toEqual([]);

    const [suggestion] = computeAttentionSuggestions(
      [app],
      [earlyEntry],
      TODAY,
    );
    expect(suggestion.days).toBe(44);
  });

  it("falls back to updated_at when there is no event for the status", () => {
    const ghostedRecently = appAt("Ghosted", "2026-01-01", {
      updated_at: "2026-12-10T09:00:00.000Z", // 5 days
    });
    const ghostedLongAgo = appAt("Ghosted", "2026-01-01", {
      updated_at: "2026-12-05T09:00:00.000Z", // 10 days
    });

    expect(
      computeAttentionSuggestions([ghostedRecently], [], TODAY),
    ).toEqual([]);
    expect(
      computeAttentionSuggestions([ghostedLongAgo], [], TODAY),
    ).toMatchObject([{ kind: "ghosted", days: 10 }]);
  });

  it("ignores deletion events when reading status history", () => {
    const app = appAt("Ghosted", "2026-01-01", {
      updated_at: "2026-12-14T09:00:00.000Z", // 1 day
    });
    const deleted = makeEvent({
      application_id: app.id,
      to_status: "Ghosted",
      event_type: "deleted",
      created_at: "2026-11-01T09:00:00.000Z",
    });

    expect(computeAttentionSuggestions([app], [deleted], TODAY)).toEqual([]);
  });
});

describe("suppression", () => {
  it("skips applications with a follow-up today or in the future", () => {
    const app = appAt("Applied", "2026-10-01", {
      follow_up_date: `${TODAY}T00:00:00.000Z`,
    });
    const future = appAt("Applied", "2026-10-01", {
      id: 2,
      follow_up_date: "2026-12-20T00:00:00.000Z",
    });
    const past = appAt("Applied", "2026-10-01", {
      id: 3,
      follow_up_date: "2026-12-14T00:00:00.000Z",
    });

    expect(computeAttentionSuggestions([app, future], [], TODAY)).toEqual([]);
    expect(computeAttentionSuggestions([past], [], TODAY)).toHaveLength(1);
  });

  it("skips a snoozed application until the snooze expires or status changes", () => {
    const app = appAt("Applied", "2026-10-01");
    const until = addDaysToDateString(TODAY, ATTENTION_SNOOZE_DAYS);

    expect(
      computeAttentionSuggestions([app], [], TODAY, {
        [String(app.id)]: { status: "Applied", until },
      }),
    ).toEqual([]);

    // Expired snooze.
    expect(
      computeAttentionSuggestions(
        [app],
        [],
        addDaysToDateString(TODAY, ATTENTION_SNOOZE_DAYS),
        { [String(app.id)]: { status: "Applied", until } },
      ),
    ).toHaveLength(1);

    // Status changed since the snooze was saved.
    expect(
      computeAttentionSuggestions([app], [], TODAY, {
        [String(app.id)]: { status: "Ghosted", until },
      }),
    ).toHaveLength(1);
  });
});

describe("ordering", () => {
  it("groups by suggestion type, most overdue first within each type", () => {
    const applied = appAt("Applied", "2026-10-01", { id: 1 }); // 75d
    const stuckOlder = appAt("Interview", "2026-01-01", { id: 2 });
    const stuckNewer = appAt("Technical Test", "2026-01-01", { id: 3 });
    const offer = appAt("Offer", "2026-01-01", { id: 4 });
    const ghosted = appAt("Ghosted", "2026-01-01", { id: 5 });

    const events = [
      enteredEvent(2, "Interview", "2026-11-01"), // 44d
      enteredEvent(3, "Technical Test", "2026-11-20"), // 25d
      enteredEvent(4, "Offer", "2026-12-01"), // 14d
      enteredEvent(5, "Ghosted", "2026-12-07"), // 8d
    ];

    const kinds = computeAttentionSuggestions(
      [ghosted, offer, stuckNewer, applied, stuckOlder],
      events,
      TODAY,
    ).map((suggestion) => [
      suggestion.application.id,
      suggestion.kind,
    ]);

    expect(kinds).toEqual([
      [1, "applied"],
      [2, "stuck"],
      [3, "stuck"],
      [4, "offer"],
      [5, "ghosted"],
    ]);
  });

  it("adds days to a date string without timezone drift", () => {
    expect(addDaysToDateString("2026-03-28", 3)).toBe("2026-03-31");
    expect(addDaysToDateString("2026-12-30", 5)).toBe("2027-01-04");
  });
});
