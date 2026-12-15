import type {
  Application,
  ApplicationEvent,
  ApplicationStatus,
} from "@/types/application.types";

import { dateOnly, daysBetween, todayString } from "./followUp";

export const APPLIED_GHOST_DAYS = 30;
export const STUCK_STAGE_DAYS = 21;
export const OFFER_OUTCOME_DAYS = 7;
export const GHOSTED_DELETE_DAYS = 7;
export const ATTENTION_SNOOZE_DAYS = 30;

export type AttentionKind =
  | "applied"
  | "stuck"
  | "offer"
  | "ghosted";

const STUCK_STAGE_STATUSES: ApplicationStatus[] = [
  "Online Assessment",
  "Phone Screen",
  "Technical Test",
  "Interview",
  "Final Interview",
];

const OFFER_STATUSES: ApplicationStatus[] = ["Offer", "Negotiation"];

const KIND_ORDER: Record<AttentionKind, number> = {
  applied: 0,
  stuck: 1,
  offer: 2,
  ghosted: 3,
};

export interface IAttentionSuggestion {
  application: Application;
  kind: AttentionKind;
  days: number;
}

export interface IAttentionSnooze {
  status: ApplicationStatus;
  until: string; // YYYY-MM-DD
}

export type AttentionSnoozes = Record<string, IAttentionSnooze>;

// Latest day the application entered its current status, from the status
// history. Rows that predate the history fall back to their last update, then
// to the applied date.
const latestStatusEntry = (
  app: Application,
  latestEntries: Map<string, string>,
): string =>
  latestEntries.get(`${app.id}:${app.status}`) ||
  dateOnly(app.updated_at) ||
  dateOnly(app.date_applied);

export const computeAttentionSuggestions = (
  applications: Application[],
  events: ApplicationEvent[],
  today: string = todayString(),
  snoozes: AttentionSnoozes = {},
): IAttentionSuggestion[] => {
  const latestEntries = new Map<string, string>();
  events.forEach((event) => {
    if (event.event_type === "deleted") return;
    const day = dateOnly(event.created_at);
    if (!day) return;
    const key = `${event.application_id}:${event.to_status}`;
    const existing = latestEntries.get(key);
    if (!existing || day > existing) latestEntries.set(key, day);
  });

  const suggestions: IAttentionSuggestion[] = [];

  applications.forEach((app) => {
    // A current or upcoming follow-up is already the user's plan, so it also
    // suppresses the suggestion.
    const followUp = dateOnly(app.follow_up_date);
    if (followUp && followUp >= today) return;

    const snooze = snoozes[String(app.id)];
    if (snooze && snooze.status === app.status && snooze.until > today) return;

    let kind: AttentionKind;
    let since: string;
    let threshold: number;

    if (app.status === "Applied") {
      kind = "applied";
      since = dateOnly(app.date_applied);
      threshold = APPLIED_GHOST_DAYS;
    } else if (STUCK_STAGE_STATUSES.includes(app.status)) {
      kind = "stuck";
      since = latestStatusEntry(app, latestEntries);
      threshold = STUCK_STAGE_DAYS;
    } else if (OFFER_STATUSES.includes(app.status)) {
      kind = "offer";
      since = latestStatusEntry(app, latestEntries);
      threshold = OFFER_OUTCOME_DAYS;
    } else if (app.status === "Ghosted") {
      kind = "ghosted";
      since = latestStatusEntry(app, latestEntries);
      threshold = GHOSTED_DELETE_DAYS;
    } else {
      return;
    }

    if (!since) return;
    const days = daysBetween(since, today);
    if (days < threshold) return;

    suggestions.push({ application: app, kind, days });
  });

  return suggestions.sort(
    (a, b) =>
      KIND_ORDER[a.kind] - KIND_ORDER[b.kind] || b.days - a.days,
  );
};
