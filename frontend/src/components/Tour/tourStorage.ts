// "Seen" is permanent (localStorage); "snoozed" only survives the browser tab.
// Together they give the tour one behaviour: dismiss it with the box ticked and
// it never returns, untick it and it waits for the next sign-in.
const SEEN_PREFIX = "tour-seen";
const SNOOZED_PREFIX = "tour-snoozed";

const seenKey = (userId: number) => `${SEEN_PREFIX}:${userId}`;
const snoozedKey = (userId: number) => `${SNOOZED_PREFIX}:${userId}`;

// Blocked storage reads look like "never seen", so the tour still appears.
export const hasSeenTour = (userId: number): boolean => {
  try {
    return localStorage.getItem(seenKey(userId)) === "1";
  } catch {
    return false;
  }
};

export const markTourSeen = (userId: number): void => {
  try {
    localStorage.setItem(seenKey(userId), "1");
  } catch {
    // Storage can be blocked; the tour simply reappears next time.
  }
};

export const isTourSnoozed = (userId: number): boolean => {
  try {
    return sessionStorage.getItem(snoozedKey(userId)) === "1";
  } catch {
    return false;
  }
};

export const snoozeTour = (userId: number): void => {
  try {
    sessionStorage.setItem(snoozedKey(userId), "1");
  } catch {
    // ignore
  }
};

// Called once a sign-in succeeds, so an un-ticked dismissal comes back.
export const clearTourSnooze = (userId: number): void => {
  try {
    sessionStorage.removeItem(snoozedKey(userId));
  } catch {
    // ignore
  }
};
