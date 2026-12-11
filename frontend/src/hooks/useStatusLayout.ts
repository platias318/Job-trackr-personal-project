import { useCallback, useEffect, useMemo, useState } from "react";

import { preferencesService } from "@/services/preferences.service";
import type { StatusLayoutEntry } from "@/types/application.types";
import { defaultStatusLayout } from "@/utils/statusLayout";

// The user's column layout lives on their account. While it loads (or if the
// request fails) the board falls back to the default layout, so the dashboard
// never renders without columns.
export const useStatusLayout = () => {
  const [layout, setLayout] = useState<StatusLayoutEntry[]>(defaultStatusLayout);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    preferencesService
      .getStatusLayout()
      .then((stored) => {
        if (!cancelled) setLayout(stored);
      })
      .catch(() => undefined)
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const save = useCallback(async (next: StatusLayoutEntry[]) => {
    const stored = await preferencesService.saveStatusLayout(next);
    setLayout(stored);
  }, []);

  const visibleStatuses = useMemo(
    () => layout.filter((entry) => entry.visible).map((entry) => entry.status),
    [layout],
  );

  const hiddenStatuses = useMemo(
    () => layout.filter((entry) => !entry.visible).map((entry) => entry.status),
    [layout],
  );

  return {
    layout,
    visibleStatuses,
    hiddenStatuses,
    loading,
    save,
  };
};
