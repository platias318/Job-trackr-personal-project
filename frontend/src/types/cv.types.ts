// Keep in sync with MAX_CVS in backend/src/types/cv.types.ts
export const MAX_CVS = 5;

// Keep in sync with MAX_CV_SIZE_BYTES in backend/src/routes/cv.routes.ts
export const MAX_CV_SIZE_BYTES = 3 * 1024 * 1024;

export const CV_KINDS = ["resume", "cover_letter", "reference"] as const;

export type CVKind = (typeof CV_KINDS)[number];

export const KIND_TRANSLATION_KEYS: Record<CVKind, string> = {
  resume: "Dashboard.CVTab.Kinds.resume",
  cover_letter: "Dashboard.CVTab.Kinds.coverLetter",
  reference: "Dashboard.CVTab.Kinds.reference",
};

export interface CV {
  id: number;
  user_id: number;
  kind: CVKind;
  name: string;
  version_label: string | null;
  notes: string | null;
  file_url: string | null;
  is_default: boolean;
  created_at: string;
  updated_at: string;
}

export interface CreateCVPayload {
  kind: CVKind;
  file: File;
  name: string;
  version_label?: string;
  notes?: string;
  is_default?: boolean;
}

export interface UpdateCVPayload {
  name?: string;
  version_label?: string;
  notes?: string;
  is_default?: boolean;
}

export interface CVFormState {
  name: string;
  version_label: string;
  notes: string;
  is_default: boolean;
  file: File | null;
}
