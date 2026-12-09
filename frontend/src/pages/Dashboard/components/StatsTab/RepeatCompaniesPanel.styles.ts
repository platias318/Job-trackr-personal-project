import type { SxProps, Theme } from "@mui/material";

interface IRepeatCompaniesStyles {
  row: SxProps<Theme>;
  counts: SxProps<Theme>;
}

export const repeatCompaniesStyles: IRepeatCompaniesStyles = {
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
  counts: {
    display: "flex",
    flexDirection: "column",
    alignItems: "flex-end",
    flexShrink: 0,
  },
};
