import type { SxProps, Theme } from "@mui/material";

interface IStalePanelStyles {
  row: SxProps<Theme>;
  names: SxProps<Theme>;
  count: SxProps<Theme>;
}

export const stalePanelStyles: IStalePanelStyles = {
  row: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 1,
    py: 0.75,
    borderBottom: "1px solid",
    borderColor: "divider",
    "&:last-of-type": { borderBottom: "none" },
  },
  names: {
    minWidth: 0,
  },
  count: {
    flexShrink: 0,
    fontWeight: 700,
  },
};
