import type { SxProps, Theme } from "@mui/material";

interface IStatsTabStyles {
  kpiGrid: SxProps<Theme>;
  kpiCard: SxProps<Theme>;
  kpiValue: SxProps<Theme>;
  panelGrid: SxProps<Theme>;
  panel: SxProps<Theme>;
  panelHeader: SxProps<Theme>;
  panelControls: SxProps<Theme>;
  modeToggle: SxProps<Theme>;
  windowSelect: SxProps<Theme>;
  barList: SxProps<Theme>;
  barRow: SxProps<Theme>;
  barLabel: SxProps<Theme>;
  barTrack: SxProps<Theme>;
  barFill: SxProps<Theme>;
  barCount: SxProps<Theme>;
  cvRow: SxProps<Theme>;
  emptyBox: SxProps<Theme>;
}

export const statsTabStyles: IStatsTabStyles = {
  kpiGrid: {
    display: "grid",
    gridTemplateColumns: { xs: "repeat(2, 1fr)", md: "repeat(4, 1fr)" },
    gap: 2,
    mb: 3,
  },
  kpiCard: {
    p: 2,
    borderRadius: 3,
    border: "1px solid",
    borderColor: "divider",
    backgroundColor: "background.paper",
  },
  kpiValue: {
    fontWeight: 800,
    lineHeight: 1.1,
    fontSize: { xs: "1.75rem", sm: "2.25rem" },
  },
  panelGrid: {
    display: "grid",
    gridTemplateColumns: { xs: "1fr", md: "1fr 1fr" },
    gap: 2,
  },
  panel: {
    p: 2.5,
    borderRadius: 3,
    border: "1px solid",
    borderColor: "divider",
    backgroundColor: "background.paper",
  },
  panelHeader: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    flexWrap: "wrap",
    gap: 1,
    mb: 2,
  },
  panelControls: {
    display: "flex",
    alignItems: "center",
    gap: 1,
    flexWrap: "wrap",
  },
  modeToggle: {
    "& .MuiToggleButtonGroup-grouped": {
      borderColor: "text.secondary",
    },
    "& .MuiToggleButton-root": {
      px: 1.5,
      py: 0.5,
      fontSize: "0.8rem",
      fontWeight: 600,
      textTransform: "none",
      color: "text.primary",
      "&:hover": { backgroundColor: "action.hover" },
    },
    "& .MuiToggleButton-root.Mui-selected": {
      backgroundColor: "primary.main",
      color: "primary.contrastText",
      borderColor: "primary.main",
      "&:hover": { backgroundColor: "primary.dark" },
    },
  },
  windowSelect: {
    minWidth: 132,
    "& .MuiSelect-select": {
      py: 0.75,
      fontSize: "0.8rem",
    },
  },
  barList: {
    maxHeight: { xs: 360, md: 420 },
    overflowY: "auto",
    pr: 0.5,
  },
  barRow: {
    display: "grid",
    gridTemplateColumns: "minmax(90px, 130px) 1fr 28px",
    alignItems: "center",
    gap: 1.5,
    mb: 1.25,
  },
  barLabel: {
    fontSize: "0.85rem",
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  },
  barTrack: {
    height: 10,
    borderRadius: 5,
    backgroundColor: "action.hover",
    overflow: "hidden",
  },
  barFill: {
    height: "100%",
    borderRadius: 5,
    transformOrigin: "left",
    animation: "statsGrowX 600ms ease-out both",
    "@keyframes statsGrowX": {
      from: { transform: "scaleX(0)" },
      to: { transform: "scaleX(1)" },
    },
    "@media (prefers-reduced-motion: reduce)": { animation: "none" },
  },
  barCount: {
    fontSize: "0.85rem",
    fontWeight: 700,
    textAlign: "right",
  },
  cvRow: {
    display: "flex",
    flexDirection: "column",
    gap: 0.75,
    mb: 2,
  },
  emptyBox: {
    textAlign: "center",
    py: 8,
  },
};
