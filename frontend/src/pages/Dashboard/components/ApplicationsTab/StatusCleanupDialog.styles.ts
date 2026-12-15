import type { SxProps, Theme } from "@mui/material";

interface IStatusCleanupDialogStyles {
  note: SxProps<Theme>;
  actions: SxProps<Theme>;
}

export const statusCleanupDialogStyles: IStatusCleanupDialogStyles = {
  note: {
    mt: 1.5,
  },
  actions: {
    px: 3,
    pb: 2,
  },
};
