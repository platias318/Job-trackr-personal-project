// The order follows the dashboard's DOM order, so the spotlight never has to
// jump back up the page between steps. `target` is the value of the element's
// `data-tour` attribute; the copy lives under `Tour.steps.<id>` in the locales.
export type TourStepId =
  | "tabs"
  | "add"
  | "paste"
  | "toolbar"
  | "columns"
  | "filters"
  | "account";

export interface TourStep {
  id: TourStepId;
  target: string;
}

export const TOUR_STEPS: TourStep[] = [
  { id: "tabs", target: "tour-tabs" },
  { id: "add", target: "tour-add-application" },
  { id: "paste", target: "tour-paste-job" },
  { id: "toolbar", target: "tour-toolbar" },
  { id: "columns", target: "tour-columns" },
  { id: "filters", target: "tour-filters" },
  { id: "account", target: "tour-account" },
];
