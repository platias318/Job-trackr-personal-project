// eslint-disable-next-line react-x/no-use-context
import { useContext, useEffect } from "react";

import { TourContext, type TourContextValue } from "@/context/TourContext";

// The account menu also runs on the Home page, where there is no provider, so
// these resolve to null instead of throwing.
// eslint-disable-next-line react-x/no-use-context
const useTourContext = (): TourContextValue | null => useContext(TourContext);

export const useTourStart = () => useTourContext()?.start;

export const useTourActive = () => useTourContext()?.isActive ?? false;

export const useTourReady = (ready: boolean) => {
  const markReady = useTourContext()?.markReady;

  useEffect(() => {
    if (ready && markReady) markReady();
  }, [ready, markReady]);
};
