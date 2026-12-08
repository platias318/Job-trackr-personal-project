import { useState } from "react";

export type ApplicationsView = "table" | "board";

const STORAGE_KEY = "applications-view";

const readView = (): ApplicationsView => {
  try {
    return localStorage.getItem(STORAGE_KEY) === "board" ? "board" : "table";
  } catch {
    return "table";
  }
};

export const useApplicationsView = () => {
  const [view, setViewState] = useState<ApplicationsView>(readView);

  const setView = (next: ApplicationsView) => {
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // ignore
    }
    setViewState(next);
  };

  return { view, setView };
};
