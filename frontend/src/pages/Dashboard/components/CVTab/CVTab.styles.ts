import type { Theme } from "@emotion/react";
import type { SxProps } from "@mui/material";

interface ICVTabStyles {
  header: SxProps<Theme>;
  sections: SxProps<Theme>;
  section: SxProps<Theme>;
  sectionHeader: SxProps<Theme>;
  grid: SxProps<Theme>;
  emptyBox: SxProps<Theme>;
  emptyStateIcon: SxProps<Theme>;
}

export const cvTabStyles: ICVTabStyles = {
  header: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    flexWrap: "wrap",
    gap: 2,
    mb: 3,
  },
  sections: {
    display: "flex",
    flexDirection: "column",
    gap: 4,
  },
  section: {
    display: "flex",
    flexDirection: "column",
    gap: 1.5,
  },
  sectionHeader: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    flexWrap: "wrap",
    gap: 1,
    pb: 1,
    borderBottom: 1,
    borderColor: "divider",
  },
  grid: {
    display: "grid",
    gridTemplateColumns: {
      xs: "1fr",
      sm: "repeat(2, 1fr)",
      md: "repeat(3, 1fr)",
    },
    gap: 2,
  },
  emptyBox: {
    textAlign: "center",
    py: 4,
    border: 1,
    borderStyle: "dashed",
    borderColor: "divider",
    borderRadius: 2,
  },
  emptyStateIcon: {
    fontSize: 32,
    color: "text.disabled",
    mb: 1,
  },
};
