import { useCallback, useEffect, useState } from "react";

import type {
  Application,
  ApplicationEvent,
} from "@/types/application.types";
import {
  ATTENTION_SNOOZE_DAYS,
  computeAttentionSuggestions,
  type IAttentionSuggestion,
} from "@/utils/attention";
import {
  getAttentionSnoozes,
  markAttentionPrompted,
  saveAttentionSnoozes,
  wasAttentionPromptedToday,
} from "@/utils/attentionStorage";
import { addDaysToDateString, todayString } from "@/utils/followUp";

interface IOptions {
  userId: number;
  applications: Application[];
  events: ApplicationEvent[];
}

// Computes the daily "needs attention" list once, when the prompt component
// mounts with the dashboard data ready. Appearing at most once per calendar
// day per user is enforced through localStorage.
export const useAttentionPrompt = ({
  userId,
  applications,
  events,
}: IOptions) => {
  const [suggestions, setSuggestions] = useState<IAttentionSuggestion[]>(() => {
    const today = todayString();
    if (wasAttentionPromptedToday(userId, today)) return [];
    return computeAttentionSuggestions(
      applications,
      events,
      today,
      getAttentionSnoozes(userId),
    );
  });
  const [dismissed, setDismissed] = useState(false);

  // Mark the daily check as done even when there was nothing to show: the
  // prompt only runs when the dashboard opens, never mid-session.
  useEffect(() => {
    const today = todayString();
    if (!wasAttentionPromptedToday(userId, today)) {
      markAttentionPrompted(userId, today);
    }
  }, [userId]);

  const removeSuggestion = useCallback((id: number) => {
    setSuggestions((prev) =>
      prev.filter((suggestion) => suggestion.application.id !== id),
    );
  }, []);

  const dismiss = useCallback(() => setDismissed(true), []);

  const keep = useCallback(
    (app: Application) => {
      const snoozes = getAttentionSnoozes(userId);
      saveAttentionSnoozes(userId, {
        ...snoozes,
        [String(app.id)]: {
          status: app.status,
          until: addDaysToDateString(todayString(), ATTENTION_SNOOZE_DAYS),
        },
      });
      removeSuggestion(app.id);
    },
    [removeSuggestion, userId],
  );

  return {
    suggestions,
    open: !dismissed && suggestions.length > 0,
    dismiss,
    removeSuggestion,
    keep,
  };
};
