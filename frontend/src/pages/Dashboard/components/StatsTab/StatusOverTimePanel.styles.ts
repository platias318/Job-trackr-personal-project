import type { SxProps, Theme } from "@mui/material";

interface IStatusOverTimeStyles {
  chart: SxProps<Theme>;
  column: SxProps<Theme>;
  plot: SxProps<Theme>;
  segment: SxProps<Theme>;
  legend: SxProps<Theme>;
  legendItem: SxProps<Theme>;
  dot: SxProps<Theme>;
}

export const statusOverTimeStyles: IStatusOverTimeStyles = {
  chart: {
    display: "flex",
    alignItems: "flex-end",
    gap: { xs: 0.75, sm: 1.5 },
    pt: 2,
  },
  column: {
    flex: 1,
    display: "flex",
    flexDirection: "column",
    justifyContent: "flex-end",
    alignItems: "center",
    gap: 0.5,
    minWidth: 0,
  },
  plot: {
    display: "flex",
    flexDirection: "column-reverse",
    width: "100%",
    maxWidth: 40,
    height: 150,
    borderRadius: "8px 8px 0 0",
    overflow: "hidden",
  },
  segment: {
    width: "100%",
    flexShrink: 0,
  },
  legend: {
    display: "flex",
    flexWrap: "wrap",
    gap: 1.5,
    mt: 2,
  },
  legendItem: {
    display: "flex",
    alignItems: "center",
    gap: 0.75,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: "50%",
  },
};
