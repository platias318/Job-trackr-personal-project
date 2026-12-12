import AutoFixHighIcon from "@mui/icons-material/AutoFixHigh";
import { Box, Button, CircularProgress, TextField } from "@mui/material";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import {
  applicationService,
  ParseDescriptionError,
} from "@/services/application.service";
import {
  type JobDraft,
  MAX_DESCRIPTION_LENGTH,
  MIN_DESCRIPTION_LENGTH,
  type ParseFailureCode,
} from "@/types/application.types";

import { pasteJobBarStyles } from "./PasteJobBar.styles";

interface IProps {
  disabled: boolean;
  onParsed: (draft: JobDraft) => void;
}

type TErrorKey = "rateLimited" | "busy" | "failed";

// Every 429 gets the sentence that matches its cause, so "wait a minute" is not
// said for a provider quota that will not clear that fast.
const ERROR_KEYS: Record<ParseFailureCode, TErrorKey> = {
  rate_limited: "rateLimited",
  ai_busy: "busy",
};

export const PasteJobBar = ({ disabled, onParsed }: IProps) => {
  const { t } = useTranslation();

  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorKey, setErrorKey] = useState<TErrorKey | null>(null);

  const tooShort = text.trim().length < MIN_DESCRIPTION_LENGTH;

  const handleParse = async () => {
    setLoading(true);
    setErrorKey(null);
    try {
      onParsed(await applicationService.parseDescription(text.trim()));
      setText("");
    } catch (err: unknown) {
      // The text stays in the box so the user can simply try again.
      const reason = err instanceof ParseDescriptionError ? err.reason : null;
      setErrorKey(reason ? ERROR_KEYS[reason] : "failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box sx={pasteJobBarStyles.root} data-tour="tour-paste-job">
      <TextField
        size="small"
        fullWidth
        multiline
        rows={3}
        value={text}
        onChange={(e) => setText(e.target.value)}
        disabled={disabled || loading}
        label={t("Dashboard.ApplicationsTab.pasteJob.label")}
        error={errorKey !== null}
        helperText={
          errorKey
            ? t(`Dashboard.ApplicationsTab.pasteJob.${errorKey}`)
            : t("Dashboard.ApplicationsTab.pasteJob.helper")
        }
        // A plain textarea keeps its size when the user drags it; MUI's
        // auto-growing textarea would reset the height on every keystroke.
        slotProps={{
          input: { inputComponent: "textarea" },
          htmlInput: { maxLength: MAX_DESCRIPTION_LENGTH },
        }}
        sx={pasteJobBarStyles.input}
      />
      <Button
        variant="outlined"
        sx={pasteJobBarStyles.button}
        disabled={disabled || loading || tooShort}
        onClick={handleParse}
        startIcon={
          loading ? <CircularProgress size={16} /> : <AutoFixHighIcon />
        }
      >
        {t("Dashboard.ApplicationsTab.pasteJob.button")}
      </Button>
    </Box>
  );
};
