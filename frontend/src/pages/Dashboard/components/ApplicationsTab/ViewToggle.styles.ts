import type { SxProps, Theme } from "@mui/material";

interface IViewToggleStyles {
  group: SxProps<Theme>;
}

export const viewToggleStyles: IViewToggleStyles = {
  group: {
    flexShrink: 0,
    height: 40,
    "& .MuiToggleButton-root": {
      px: 1.5,
    },
  },
};
