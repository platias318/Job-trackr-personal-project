import type { ApplicationStatus } from "@/types/application.types";

import type { AttentionSnoozes } from "./attention";

const PROMPTED_PREFIX = "attention-prompted";
const SNOOZE_PREFIX = "attention-snoozes";

const promptedKey = (userId: number) => `${PROMPTED_PREFIX}:${userId}`;
const snoozeKey = (userId: number) => `${SNOOZE_PREFIX}:${userId}`;

// Blocked storage reads look like "not shown yet", so the prompt still runs.
export const wasAttentionPromptedToday = (
  userId: number,
  today: string,
): boolean => {
  try {
    return localStorage.getItem(promptedKey(userId)) === today;
  } catch {
    return false;
  }
};

// Blocked writes fail quietly; the prompt simply comes back next visit.
export const markAttentionPrompted = (
  userId: number,
  today: string,
): void => {
  try {
    localStorage.setItem(promptedKey(userId), today);
  } catch {
    // ignore
  }
};

// Snoozes are keyed by application id and remember the status they were saved
// under, so moving the application makes the old snooze stop applying.
export const getAttentionSnoozes = (
  userId: number,
): AttentionSnoozes => {
  try {
    const raw = localStorage.getItem(snoozeKey(userId));
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return {};
    }

    const snoozes: AttentionSnoozes = {};
    Object.entries(parsed as Record<string, unknown>).forEach(
      ([appId, value]) => {
        if (!value || typeof value !== "object") return;
        const { status, until } = value as {
          status?: unknown;
          until?: unknown;
        };
        if (typeof status === "string" && typeof until === "string") {
          snoozes[appId] = {
            status: status as ApplicationStatus,
            until,
          };
        }
      },
    );
    return snoozes;
  } catch {
    return {};
  }
};

export const saveAttentionSnoozes = (
  userId: number,
  snoozes: AttentionSnoozes,
): void => {
  try {
    localStorage.setItem(snoozeKey(userId), JSON.stringify(snoozes));
  } catch {
    // ignore
  }
};
