import type { CV } from "@/types/cv.types";

// "Frontend CV (v3)" when the CV has a version label, otherwise just its name.
export const cvDisplayName = (
  cv: Pick<CV, "name" | "version_label">,
): string => (cv.version_label ? `${cv.name} (${cv.version_label})` : cv.name);

export const buildCvNameMap = (cvs: CV[]): Map<number, string> =>
  new Map(cvs.map((cv) => [cv.id, cvDisplayName(cv)]));
