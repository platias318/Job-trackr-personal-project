export const MAX_APPLICATIONS = 20;

export const APPLICATION_STATUSES = [
  "Applied",
  "Interview",
  "Technical Test",
  "Offer",
  "Accepted",
  "Rejected",
  "Ghosted",
  "Withdrawn",
] as const;

export type ApplicationStatus = (typeof APPLICATION_STATUSES)[number];

export interface Application {
  id: number;
  user_id: number;
  company_name: string;
  job_title: string;
  status: ApplicationStatus;
  date_applied: string;
  job_link: string | null;
  linkedin_link: string | null;
  notes: string | null;
  follow_up_date: string | null;
  cv_id: number | null;
  created_at: Date;
  updated_at: Date;
}

export type CreateApplicationPayload = {
  company_name: string;
  job_title: string;
  status: ApplicationStatus;
  date_applied: string;
  job_link?: string | null;
  linkedin_link?: string | null;
  notes?: string | null;
  follow_up_date?: string | null;
  cv_id?: number | null;
};

export interface UpdateApplicationPayload {
  company_name?: string;
  job_title?: string;
  status?: ApplicationStatus;
  date_applied?: string;
  job_link?: string | null;
  linkedin_link?: string | null;
  notes?: string | null;
  follow_up_date?: string | null;
  cv_id?: number | null;
}

// Longest job description the API accepts. Keep in sync on both sides.
export const MIN_DESCRIPTION_LENGTH = 50;
export const MAX_DESCRIPTION_LENGTH = 15_000;

// What the AI could read from a pasted job description. It only pre-fills the
// form: nothing is saved until the user submits it.
export interface JobDraft {
  company_name: string;
  job_title: string;
  notes: string;
}

// A `429` from /parse-description says which limit was hit, so the UI can name
// the exact reason instead of blaming the AI for everything.
export type ParseFailureCode = "rate_limited" | "ai_busy";
