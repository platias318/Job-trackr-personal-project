import { useEffect, useState } from "react";

import { applicationService } from "@/services/application.service";
import type { ApplicationEvent } from "@/types/application.types";

// Status history is an extra on the Stats tab: if it fails to load the tab
// still works from each application's current status.
export const useApplicationEvents = () => {
  const [events, setEvents] = useState<ApplicationEvent[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    applicationService
      .getEvents()
      .then((data) => {
        if (!cancelled) setEvents(data);
      })
      .catch(() => {
        if (!cancelled) setEvents([]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return { events, loading };
};
