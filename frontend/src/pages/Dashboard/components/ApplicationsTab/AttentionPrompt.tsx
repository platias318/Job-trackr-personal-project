import { useAttentionPrompt } from "@/hooks/useAttentionPrompt";
import type {
  Application,
  ApplicationEvent,
} from "@/types/application.types";

import { AttentionDialog } from "./AttentionDialog";

interface IProps {
  userId: number;
  applications: Application[];
  events: ApplicationEvent[];
  onMoveToGhosted: (app: Application) => void | Promise<void>;
  onFollowUp: (app: Application) => void | Promise<void>;
  onEdit: (app: Application) => void;
  onDelete: (app: Application) => void | Promise<void>;
}

// Mounted only once applications and their history have loaded, so the hook's
// lazy initial state sees complete data and the daily check runs exactly once.
export const AttentionPrompt = ({
  userId,
  applications,
  events,
  onMoveToGhosted,
  onFollowUp,
  onEdit,
  onDelete,
}: IProps) => {
  const { suggestions, open, dismiss, keep, removeSuggestion } =
    useAttentionPrompt({
      userId,
      applications,
      events,
    });

  // Rows only leave the list after their action succeeds; on failure the
  // parent shows a toast and rethrows, so the row stays available for a retry.
  const runAndRemove = async (
    app: Application,
    action: (app: Application) => void | Promise<void>,
  ) => {
    await action(app);
    removeSuggestion(app.id);
  };

  return (
    <AttentionDialog
      open={open}
      suggestions={suggestions}
      onClose={dismiss}
      onKeep={keep}
      onMoveToGhosted={(app) => runAndRemove(app, onMoveToGhosted)}
      onFollowUp={(app) => runAndRemove(app, onFollowUp)}
      onEdit={(app) => {
        dismiss();
        onEdit(app);
      }}
      onDelete={(app) => runAndRemove(app, onDelete)}
    />
  );
};
