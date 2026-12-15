import CloseIcon from "@mui/icons-material/Close";
import DownloadIcon from "@mui/icons-material/Download";
import {
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  Typography,
  useMediaQuery,
  useTheme,
} from "@mui/material";
import { useTranslation } from "react-i18next";

import type { CV } from "@/types/cv.types";

import { cvPreviewDialogStyles } from "./CVPreviewDialog.styles";

interface IProps {
  cv: CV | null;
  onClose: () => void;
}

// The PDF lives on Vercel Blob's CDN, so it is framed directly instead of going
// through our API. "Open in a new tab" always works even if the CDN ever
// refuses to be framed.
export const CVPreviewDialog = ({ cv, onClose }: IProps) => {
  const { t } = useTranslation();
  const theme = useTheme();
  const fullScreen = useMediaQuery(theme.breakpoints.down("sm"));

  const title = cv?.name ?? "";
  const fileUrl = cv?.file_url ?? null;

  return (
    <Dialog
      open={!!cv}
      onClose={onClose}
      fullWidth
      maxWidth="lg"
      fullScreen={fullScreen}
    >
      <DialogTitle sx={cvPreviewDialogStyles.title}>
        <Typography
          component="span"
          variant="h6"
          fontWeight={600}
          sx={cvPreviewDialogStyles.titleText}
        >
          {title}
        </Typography>
        <IconButton
          size="small"
          onClick={onClose}
          aria-label={t("Dashboard.CVTab.close")}
        >
          <CloseIcon fontSize="small" />
        </IconButton>
      </DialogTitle>

      <DialogContent dividers sx={cvPreviewDialogStyles.content}>
        {cv && !fileUrl && (
          <Typography color="text.secondary" sx={{ p: 2 }}>
            {t("Dashboard.CVTab.noFile")}
          </Typography>
        )}
        {fileUrl && (
          <Box sx={cvPreviewDialogStyles.frameBox}>
            <iframe
              src={fileUrl}
              title={title}
              style={cvPreviewDialogStyles.frame}
            />
          </Box>
        )}
      </DialogContent>

      <DialogActions sx={cvPreviewDialogStyles.actions}>
        {fileUrl && (
          <>
            <Button
              startIcon={<DownloadIcon />}
              href={`${fileUrl}?download=1`}
              target="_blank"
              rel="noopener noreferrer"
            >
              {t("Dashboard.CVTab.download")}
            </Button>
            <Button href={fileUrl} target="_blank" rel="noopener noreferrer">
              {t("Dashboard.CVTab.openInNewTab")}
            </Button>
          </>
        )}
        <Button variant="contained" onClick={onClose}>
          {t("Dashboard.CVTab.close")}
        </Button>
      </DialogActions>
    </Dialog>
  );
};
