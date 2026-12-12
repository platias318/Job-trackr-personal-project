// eslint-disable-next-line react-x/no-use-context
import { useContext, useEffect } from "react";

import { TourContext } from "@/context/TourContext";

// The account menu also runs on the Home page, where there is no provider, so
// these resolve to null instead of throwing.
// eslint-disable-next-line react-x/no-use-context
export const useTourStart = () => useContext(TourContext)?.start;

// eslint-disable-next-line react-x/no-use-context
export const useTourActive = () => useContext(TourContext)?.isActive ?? false;

export const useTourReady = (ready: boolean) => {
  // eslint-disable-next-line react-x/no-use-context
  const markReady = useContext(TourContext)?.markReady;

  useEffect(() => {
    if (ready && markReady) markReady();
  }, [ready, markReady]);
};
