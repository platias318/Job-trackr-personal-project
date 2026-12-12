import { createContext } from "react";

export interface TourContextValue {
  /** True while the tour overlay is on screen. */
  isActive: boolean;
  /** Restarts the tour from the first step, ignoring the stored "seen" flag. */
  start: () => void;
  /** Reported by the Applications tab once its data has settled. */
  markReady: () => void;
}

// Null means "no provider above me": the Home page renders the account menu
// without a dashboard, and it must not offer to start a tour it cannot show.
export const TourContext = createContext<TourContextValue | null>(null);
