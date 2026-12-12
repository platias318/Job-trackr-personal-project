import { useCallback, useEffect, useMemo, useState } from "react";

import { preferencesService } from "@/services/preferences.service";
import type {
  ApplicationStatus,
  StatusLayoutEntry,
} from "@/types/application.types";
import { defaultStatusLayout } from "@/utils/statusLayout";

// The user's column layout lives on their account. While it loads (or if the
// request fails) the board falls back to the default layout, so the dashboard
// never renders without columns.
export const useStatusLayout = () => {
  const [layout, setLayout] = useState<StatusLayoutEntry[]>(defaultStatusLayout);

  useEffect(() => {
    let cancelled = false;

    preferencesService
      .getStatusLayout()
      .then((stored) => {
        if (!cancelled) setLayout(stored);
      })
      .catch(() => undefined);

    return () => {
      cancelled = true;
    };
  }, []);

  const save = useCallback(async (next: StatusLayoutEntry[]) => {
    const stored = await preferencesService.saveStatusLayout(next);
    setLayout(stored);
  }, []);

  const { visibleStatuses, hiddenStatuses } = useMemo(() => {
    const visible: ApplicationStatus[] = [];
    const hidden: ApplicationStatus[] = [];

    for (const entry of layout) {
      (entry.visible ? visible : hidden).push(entry.status);
    }

    return { visibleStatuses: visible, hiddenStatuses: hidden };
  }, [layout]);

  return {
    layout,
    visibleStatuses,
    hiddenStatuses,
    save,
  };
};
