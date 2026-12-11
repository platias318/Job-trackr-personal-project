import type { StatusLayoutEntry } from "@/types/application.types";

import api from "./api";

export const preferencesService = {
  getStatusLayout: async (): Promise<StatusLayoutEntry[]> => {
    const res = await api.get<{ layout: StatusLayoutEntry[] }>(
      "/api/preferences/status-layout",
    );
    return res.data.layout;
  },
  saveStatusLayout: async (
    layout: StatusLayoutEntry[],
  ): Promise<StatusLayoutEntry[]> => {
    const res = await api.patch<{ layout: StatusLayoutEntry[] }>(
      "/api/preferences/status-layout",
      { layout },
    );
    return res.data.layout;
  },
};
