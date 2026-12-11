import { describe, expect, it } from "vitest";

import { makeApplication, makeEvent } from "@/test/factories";
import type { ApplicationStatus } from "@/types/application.types";

import {
  computeFunnel,
  computeRepeatCompanies,
  computeStaleApplications,
  computeStatusOverTime,
  countByStatus,
  reachedEntries,
} from "./history";

// Wednesday 18 Nov 2026.
const TODAY = "2026-11-18";

const day = (date: string) => `${date}T09:00:00.000Z`;

const changed = (
  applicationId: number,
  from: ApplicationStatus,
  to: ApplicationStatus,
  date: string,
) =>
  makeEvent({
    application_id: applicationId,
    from_status: from,
    to_status: to,
    event_type: "status_changed",
    created_at: day(date),
  });

const created = (
  applicationId: number,
  status: ApplicationStatus,
  date: string,
) =>
  makeEvent({
    application_id: applicationId,
    from_status: null,
    to_status: status,
    event_type: "created",
    created_at: day(date),
  });

const deleted = (
  applicationId: number,
  status: ApplicationStatus,
  date: string,
) =>
  makeEvent({
    application_id: applicationId,
    from_status: status,
    to_status: status,
    event_type: "deleted",
    created_at: day(date),
  });

describe("reachedEntries", () => {
  it("keeps a deleted application through its events when no row is left", () => {
    const entries = reachedEntries(
      [],
      [
        created(99, "Applied", "2026-09-01"),
        changed(99, "Applied", "Rejected", "2026-10-01"),
        deleted(99, "Rejected", "2026-10-02"),
      ],
    );

    expect(entries).toEqual([
      { applicationId: 99, status: "Applied", at: "2026-09-01" },
      { applicationId: 99, status: "Rejected", at: "2026-10-01" },
    ]);
  });

  it("counts the status an application had when it was deleted", () => {
    const entries = reachedEntries([], [deleted(5, "Rejected", "2026-10-02")]);

    expect(entries).toEqual([
      { applicationId: 5, status: "Rejected", at: "2026-10-02" },
    ]);
  });

  it("counts a status that only appears as the origin of a later move", () => {
    // History that predates the log: the only trace of Applied is the move
    // that left it. Without this the application is never counted as applied.
    const entries = reachedEntries(
      [],
      [changed(7, "Applied", "Ghosted", "2026-10-05")],
    );

    expect(entries).toEqual([
      { applicationId: 7, status: "Applied", at: "2026-10-05" },
      { applicationId: 7, status: "Ghosted", at: "2026-10-05" },
    ]);
  });

  it("keeps the earliest date for a status reached more than once", () => {
    const entries = reachedEntries(
      [],
      [
        created(1, "Applied", "2026-09-01"),
        changed(1, "Applied", "Interview", "2026-09-10"),
        changed(1, "Interview", "Applied", "2026-10-01"),
      ],
    );

    expect(entries.find((e) => e.status === "Applied")?.at).toBe("2026-09-01");
  });

  it("falls back to the live application's current status when no event proves it", () => {
    const entries = reachedEntries(
      [
        makeApplication({
          id: 1,
          status: "Offer",
          updated_at: "2026-11-10T12:00:00.000Z",
        }),
      ],
      [created(1, "Applied", "2026-09-01")],
    );

    expect(entries).toEqual([
      { applicationId: 1, status: "Applied", at: "2026-09-01" },
      { applicationId: 1, status: "Offer", at: "2026-11-10" },
    ]);
  });

  it("uses date_applied when updated_at is missing", () => {
    const entries = reachedEntries(
      [
        makeApplication({
          id: 1,
          status: "Rejected",
          date_applied: "2026-10-05",
          updated_at: "",
        }),
      ],
      [],
    );

    expect(entries).toEqual([
      { applicationId: 1, status: "Rejected", at: "2026-10-05" },
    ]);
  });
});

describe("countByStatus", () => {
  const events = [
    created(1, "Applied", "2026-09-01"),
    changed(1, "Applied", "Rejected", "2026-10-01"),
    created(2, "Applied", "2026-09-15"),
    changed(2, "Applied", "Rejected", "2026-11-10"),
    created(3, "Applied", "2026-09-20"),
    changed(3, "Applied", "Interview", "2026-10-10"),
    changed(3, "Interview", "Rejected", "2026-10-20"),
    created(4, "Applied", "2026-02-01"),
    changed(4, "Applied", "Rejected", "2026-03-01"),
    deleted(4, "Rejected", "2026-03-02"),
  ];

  it("counts distinct applications per status inside the window", () => {
    const counts = countByStatus(reachedEntries([], events), 90, TODAY);

    expect(counts.Rejected).toBe(3); // 1, 2, 3 (4 is older than 90 days)
    expect(counts.Interview).toBe(1);
    expect(counts.Applied).toBe(3); // 1, 2, 3
  });

  it("counts one application only once per status, even after moving back", () => {
    const entries = reachedEntries(
      [],
      [
        created(1, "Applied", "2026-10-01"),
        changed(1, "Applied", "Rejected", "2026-10-02"),
        changed(1, "Rejected", "Applied", "2026-10-03"),
        changed(1, "Applied", "Rejected", "2026-10-04"),
      ],
    );

    expect(countByStatus(entries, 365, TODAY).Rejected).toBe(1);
  });

  it("counts an application in every status it reached", () => {
    const entries = reachedEntries(
      [],
      [
        created(1, "Applied", "2026-10-01"),
        changed(1, "Applied", "Interview", "2026-10-05"),
        changed(1, "Interview", "Offer", "2026-10-10"),
      ],
    );
    const counts = countByStatus(entries, 90, TODAY);

    expect(counts).toMatchObject({ Applied: 1, Interview: 1, Offer: 1 });
  });

  it("includes an application deleted after a rejection", () => {
    const entries = reachedEntries(
      [],
      [
        created(9, "Applied", "2026-10-01"),
        changed(9, "Applied", "Rejected", "2026-10-10"),
        deleted(9, "Rejected", "2026-10-11"),
      ],
    );

    expect(countByStatus(entries, 90, TODAY).Rejected).toBe(1);
  });

  it("counts an application whose only trace is its deletion", () => {
    // It predates the log and never moved, so the deletion is all we know.
    const entries = reachedEntries([], [deleted(8, "Rejected", "2026-10-20")]);

    expect(countByStatus(entries, 90, TODAY).Rejected).toBe(1);
    expect(countByStatus(entries, 90, TODAY).Applied).toBe(0);
  });

  it("treats the first day of the window as inside and the day before as outside", () => {
    const inside = reachedEntries([], [created(1, "Rejected", "2026-08-20")]);
    const outside = reachedEntries([], [created(2, "Rejected", "2026-08-19")]);

    expect(countByStatus(inside, 90, TODAY).Rejected).toBe(1);
    expect(countByStatus(outside, 90, TODAY).Rejected).toBe(0);
  });

  it("includes everything when the window is null", () => {
    const entries = reachedEntries([], [created(1, "Rejected", "2020-01-01")]);

    expect(countByStatus(entries, null, TODAY).Rejected).toBe(1);
  });

  it("never returns NaN and has an entry for every status", () => {
    const counts = countByStatus([], 90, TODAY);

    expect(Object.values(counts).every((n) => n === 0)).toBe(true);
    expect(Object.keys(counts)).toHaveLength(13);
  });
});

describe("computeFunnel", () => {
  it("counts applications that ever reached a stage, deleted ones included", () => {
    const applications = [
      makeApplication({ id: 1, status: "Interview" }),
      makeApplication({ id: 2, status: "Applied" }),
    ];
    const events = [
      created(1, "Applied", "2026-09-01"),
      changed(1, "Applied", "Interview", "2026-09-10"),
      created(3, "Applied", "2026-09-05"),
      changed(3, "Applied", "Rejected", "2026-09-20"),
      deleted(3, "Rejected", "2026-09-21"),
    ];

    expect(computeFunnel(applications, events)).toEqual({
      applied: 3,
      responded: 2, // the live interview and the deleted rejection
      interview: 1,
      offer: 0,
    });
  });

  it("falls back to current statuses when there is no history", () => {
    const applications = [
      makeApplication({ id: 1, status: "Offer" }),
      makeApplication({ id: 2, status: "Rejected" }),
    ];

    expect(computeFunnel(applications, [])).toEqual({
      applied: 2,
      responded: 2,
      interview: 1,
      offer: 1,
    });
  });

  it("counts an interview that only appears as the origin of a rejection", () => {
    // The application was interviewed before the log existed and rejected
    // after it, so Interview has no event of its own.
    const funnel = computeFunnel(
      [makeApplication({ id: 1, status: "Rejected" })],
      [changed(1, "Interview", "Rejected", "2026-10-01")],
    );

    expect(funnel).toEqual({
      applied: 1,
      responded: 1,
      interview: 1,
      offer: 0,
    });
  });

  it("counts an application deleted without ever changing status", () => {
    const funnel = computeFunnel([], [deleted(4, "Applied", "2026-10-01")]);

    expect(funnel).toEqual({
      applied: 1,
      responded: 0,
      interview: 0,
      offer: 0,
    });
  });

  it("returns zeros when there is nothing at all", () => {
    expect(computeFunnel([], [])).toEqual({
      applied: 0,
      responded: 0,
      interview: 0,
      offer: 0,
    });
  });
});

describe("computeStatusOverTime", () => {
  it("builds one bucket per month, oldest first", () => {
    const buckets = computeStatusOverTime([], [], 3, TODAY);

    expect(buckets.map((b) => b.month)).toEqual([
      "2026-09",
      "2026-10",
      "2026-11",
    ]);
    expect(buckets.every((b) => b.total === 0)).toBe(true);
  });

  it("counts entries into each status in the right month", () => {
    const events = [
      created(1, "Applied", "2026-09-05"),
      changed(1, "Applied", "Rejected", "2026-10-01"),
      created(2, "Applied", "2026-10-02"),
      changed(2, "Applied", "Interview", "2026-10-08"),
      changed(2, "Interview", "Offer", "2026-11-05"),
      created(3, "Applied", "2026-11-06"),
    ];

    const [sep, oct, nov] = computeStatusOverTime([], events, 3, TODAY);

    expect(sep.counts).toMatchObject({ Applied: 1, Rejected: 0 });
    expect(oct.counts).toMatchObject({ Applied: 1, Interview: 1, Rejected: 1 });
    expect(nov.counts).toMatchObject({ Offer: 1, Applied: 1 });
    expect(nov.total).toBe(2);
  });

  it("ignores entries older than the first month shown", () => {
    const events = [created(1, "Applied", "2026-08-31")];

    const buckets = computeStatusOverTime([], events, 3, TODAY);

    expect(buckets.reduce((sum, b) => sum + b.total, 0)).toBe(0);
  });

  it("does not double-count a deletion of the same status", () => {
    const events = [
      created(1, "Applied", "2026-10-01"),
      deleted(1, "Applied", "2026-10-02"),
    ];

    const oct = computeStatusOverTime([], events, 3, TODAY)[1];

    expect(oct.total).toBe(1);
  });

  it("crosses the new year correctly", () => {
    const buckets = computeStatusOverTime([], [], 4, "2027-02-15");

    expect(buckets.map((b) => b.month)).toEqual([
      "2026-11",
      "2026-12",
      "2027-01",
      "2027-02",
    ]);
  });
});

describe("computeStaleApplications", () => {
  it("flags an open application that has not moved for more than 21 days", () => {
    const rows = computeStaleApplications(
      [makeApplication({ id: 1, company_name: "Acme", status: "Applied" })],
      [created(1, "Applied", "2026-10-01")],
      TODAY,
    );

    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      days: 48,
      enteredAt: "2026-10-01",
    });
    expect(rows[0].application.company_name).toBe("Acme");
  });

  it("does not flag an application that moved recently", () => {
    const rows = computeStaleApplications(
      [makeApplication({ id: 1, status: "Interview" })],
      [
        created(1, "Applied", "2026-10-01"),
        changed(1, "Applied", "Interview", "2026-11-01"),
      ],
      TODAY,
    );

    expect(rows).toEqual([]);
  });

  it("uses the latest time it entered the current status", () => {
    const rows = computeStaleApplications(
      [makeApplication({ id: 1, status: "Applied" })],
      [
        created(1, "Applied", "2026-09-01"),
        changed(1, "Applied", "Interview", "2026-10-01"),
        changed(1, "Interview", "Applied", "2026-11-10"),
      ],
      TODAY,
    );

    expect(rows).toEqual([]); // only 8 days in the current stage
  });

  it("suppresses a stale application that has a follow-up planned", () => {
    const rows = computeStaleApplications(
      [
        makeApplication({
          id: 1,
          status: "Applied",
          follow_up_date: "2026-11-25",
        }),
      ],
      [created(1, "Applied", "2026-10-01")],
      TODAY,
    );

    expect(rows).toEqual([]);
  });

  it("still flags a stale application whose follow-up is already past", () => {
    const rows = computeStaleApplications(
      [
        makeApplication({
          id: 1,
          status: "Applied",
          follow_up_date: "2026-11-01",
        }),
      ],
      [created(1, "Applied", "2026-10-01")],
      TODAY,
    );

    expect(rows).toHaveLength(1);
  });

  it("ignores closed applications", () => {
    const rows = computeStaleApplications(
      [makeApplication({ id: 1, status: "Rejected" })],
      [changed(1, "Applied", "Rejected", "2026-10-01")],
      TODAY,
    );

    expect(rows).toEqual([]);
  });

  it("lists the most stale first", () => {
    const rows = computeStaleApplications(
      [
        makeApplication({ id: 1, company_name: "Young", status: "Applied" }),
        makeApplication({ id: 2, company_name: "Old", status: "Applied" }),
      ],
      [
        created(1, "Applied", "2026-10-15"),
        created(2, "Applied", "2026-09-01"),
      ],
      TODAY,
    );

    expect(rows.map((r) => r.application.company_name)).toEqual([
      "Old",
      "Young",
    ]);
  });
});

describe("computeRepeatCompanies", () => {
  it("groups companies regardless of case and spacing", () => {
    const rows = computeRepeatCompanies([
      makeApplication({ company_name: "Acme" }),
      makeApplication({ company_name: " acme " }),
      makeApplication({ company_name: "ACME" }),
    ]);

    expect(rows).toEqual([{ name: "Acme", count: 3, interviews: 0 }]);
  });

  it("skips companies with a single application", () => {
    const rows = computeRepeatCompanies([
      makeApplication({ company_name: "Acme" }),
      makeApplication({ company_name: "Other" }),
    ]);

    expect(rows).toEqual([]);
  });

  it("counts how many of them reached an interview", () => {
    const rows = computeRepeatCompanies([
      makeApplication({ company_name: "Acme", status: "Interview" }),
      makeApplication({ company_name: "Acme", status: "Applied" }),
      makeApplication({ company_name: "Acme", status: "Offer" }),
    ]);

    expect(rows[0]).toMatchObject({ count: 3, interviews: 2 });
  });

  it("sorts by count and then by name", () => {
    const rows = computeRepeatCompanies([
      makeApplication({ company_name: "Beta" }),
      makeApplication({ company_name: "Beta" }),
      makeApplication({ company_name: "Alpha" }),
      makeApplication({ company_name: "Alpha" }),
      makeApplication({ company_name: "Alpha" }),
    ]);

    expect(rows.map((r) => r.name)).toEqual(["Alpha", "Beta"]);
  });

  it("ignores blank company names", () => {
    const rows = computeRepeatCompanies([
      makeApplication({ company_name: "   " }),
      makeApplication({ company_name: "" }),
    ]);

    expect(rows).toEqual([]);
  });
});
