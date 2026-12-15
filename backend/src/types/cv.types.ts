export const MAX_CVS = 5;

export const CV_KINDS = ["resume", "cover_letter", "reference"] as const;

export type CVKind = (typeof CV_KINDS)[number];

export const isCVKind = (value: unknown): value is CVKind =>
  typeof value === "string" && (CV_KINDS as readonly string[]).includes(value);

export interface CV {
  id: number;
  user_id: number;
  kind: CVKind;
  name: string;
  version_label: string | null;
  notes: string | null;
  file_url: string | null;
  is_default: boolean;
  created_at: Date;
  updated_at: Date;
}

export interface CreateCVPayload {
  kind: CVKind;
  name: string;
  version_label?: string | null;
  notes?: string | null;
  is_default?: boolean;
  file_url?: string | null;
}

export interface UpdateCVPayload {
  name?: string;
  version_label?: string;
  notes?: string;
  is_default?: boolean;
}

export interface ReplaceCVFileResult {
  cv: CV;
  previousFileUrl: string | null;
}
