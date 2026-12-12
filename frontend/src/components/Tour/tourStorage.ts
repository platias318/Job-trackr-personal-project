// "Seen" is permanent (localStorage); "snoozed" only survives the browser tab.
// Together they give the tour one behaviour: dismiss it with the box ticked and
// it never returns, untick it and it waits for the next sign-in.
const SEEN_PREFIX = "tour-seen";
const SNOOZED_PREFIX = "tour-snoozed";

type TStorage = "local" | "session";

const storage = (type: TStorage): Storage =>
  type === "local" ? localStorage : sessionStorage;

// Blocked storage reads look like "never seen", so the tour still appears.
const readFlag = (type: TStorage, key: string): boolean => {
  try {
    return storage(type).getItem(key) === "1";
  } catch {
    return false;
  }
};

// Blocked writes fail quietly; the choice simply does not persist.
const writeFlag = (type: TStorage, key: string, value: boolean): void => {
  try {
    if (value) storage(type).setItem(key, "1");
    else storage(type).removeItem(key);
  } catch {
    // ignore
  }
};

const seenKey = (userId: number) => `${SEEN_PREFIX}:${userId}`;
const snoozedKey = (userId: number) => `${SNOOZED_PREFIX}:${userId}`;

export const hasSeenTour = (userId: number): boolean =>
  readFlag("local", seenKey(userId));

export const markTourSeen = (userId: number): void =>
  writeFlag("local", seenKey(userId), true);

export const isTourSnoozed = (userId: number): boolean =>
  readFlag("session", snoozedKey(userId));

export const snoozeTour = (userId: number): void =>
  writeFlag("session", snoozedKey(userId), true);

// Called once a sign-in succeeds, so an un-ticked dismissal comes back.
export const clearTourSnooze = (userId: number): void =>
  writeFlag("session", snoozedKey(userId), false);
