import type { SxProps, Theme } from "@mui/material";

interface IAttentionDialogStyles {
  content: SxProps<Theme>;
  description: SxProps<Theme>;
  list: SxProps<Theme>;
  row: SxProps<Theme>;
  info: SxProps<Theme>;
  actions: SxProps<Theme>;
  footer: SxProps<Theme>;
}

export const attentionDialogStyles: IAttentionDialogStyles = {
  content: {
    pt: 1,
  },
  description: {
    mb: 2,
  },
  list: {
    display: "flex",
    flexDirection: "column",
    gap: 1.5,
  },
  row: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    flexWrap: "wrap",
    gap: 1.5,
    p: 1.5,
    border: "1px solid",
    borderColor: "divider",
    borderRadius: 2,
    backgroundColor: "background.paper",
  },
  info: {
    flex: "1 1 180px",
    minWidth: 0,
  },
  actions: {
    display: "flex",
    alignItems: "center",
    justifyContent: "flex-end",
    flexWrap: "wrap",
    gap: 1,
  },
  footer: {
    px: 3,
    pb: 2,
  },
};
