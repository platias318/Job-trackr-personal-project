import { useSyncExternalStore } from "react";

const STORAGE_KEY = "cookie-consent";

const readConsent = (): boolean => {
  try {
    return localStorage.getItem(STORAGE_KEY) === "accepted";
  } catch {
    return false;
  }
};

// The banner and the tour both need to know the moment consent is given, so the
// answer lives outside React and is shared instead of held per component.
const listeners = new Set<() => void>();
let accepted = readConsent();

const subscribe = (listener: () => void) => {
  // Nothing has been watching since the last consumer unmounted, so trust
  // storage over the cached answer while we are not the only reader.
  if (listeners.size === 0) accepted = readConsent();

  listeners.add(listener);

  return () => {
    listeners.delete(listener);
  };
};

const getSnapshot = () => accepted;

export const useCookieConsent = () => {
  const isAccepted = useSyncExternalStore(subscribe, getSnapshot);

  const accept = () => {
    try {
      localStorage.setItem(STORAGE_KEY, "accepted");
    } catch {
      // ignore
    }

    accepted = true;
    listeners.forEach((listener) => listener());
  };

  return { accepted: isAccepted, accept };
};
