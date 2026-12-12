import {
  type ReactNode,
  useCallback,
  useMemo,
  useState,
} from "react";

import { Tour } from "@/components/Tour/Tour";
import {
  hasSeenTour,
  isTourSnoozed,
  markTourSeen,
  snoozeTour,
} from "@/components/Tour/tourStorage";
import { TourContext } from "@/context/TourContext";
import { useAuth } from "@/hooks/useAuth";
import { useCookieConsent } from "@/hooks/useCookieConsent";

// Scopes the tour to the dashboard. The overlay itself is rendered here so the
// account menu can start it from anywhere in the tree below.
export const TourProvider = ({ children }: { children: ReactNode }) => {
  const { user } = useAuth();
  const { accepted } = useCookieConsent();

  const [ready, setReady] = useState(false);
  const [manualRun, setManualRun] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const [stepIndex, setStepIndex] = useState(0);
  const [dontShowAgain, setDontShowAgain] = useState(true);

  const userId = user?.id;

  // Derived rather than opened from an effect: the tour appears as soon as the
  // tab has data and consent is settled, and stops the moment it is dismissed.
  const eligible =
    ready &&
    accepted &&
    userId !== undefined &&
    !hasSeenTour(userId) &&
    !isTourSnoozed(userId);

  const open = !dismissed && (manualRun || eligible);

  const markReady = useCallback(() => setReady(true), []);

  const start = useCallback(() => {
    setStepIndex(0);
    setDontShowAgain(true);
    setDismissed(false);
    setManualRun(true);
  }, []);

  const close = useCallback(() => {
    if (userId !== undefined) {
      if (dontShowAgain) markTourSeen(userId);
      else snoozeTour(userId);
    }

    setDismissed(true);
  }, [dontShowAgain, userId]);

  // Nothing was shown, so nothing was decided: hide it for now but leave the
  // stored verdict alone, otherwise one bad render would opt the account out.
  const abort = useCallback(() => setDismissed(true), []);

  const value = useMemo(
    () => ({ isActive: open, start, markReady }),
    [open, start, markReady],
  );

  return (
    <TourContext value={value}>
      {children}
      <Tour
        open={open}
        stepIndex={stepIndex}
        onStepChange={setStepIndex}
        dontShowAgain={dontShowAgain}
        onDontShowAgainChange={setDontShowAgain}
        onClose={close}
        onAbort={abort}
      />
    </TourContext>
  );
};
