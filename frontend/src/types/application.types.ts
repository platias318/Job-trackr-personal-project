// Keep in sync with MAX_APPLICATIONS in backend/src/types/application.types.ts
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

export const STATUS_TRANSLATION_KEYS: Record<
  //Need this for the i18n translation
  ApplicationStatus | "All",
  string
> = {
  All: "all",
  Applied: "applied",
  Interview: "interview",
  "Technical Test": "technicalTest",
  Offer: "offer",
  Accepted: "accepted",
  Rejected: "rejected",
  Ghosted: "ghosted",
  Withdrawn: "withdrawn",
};

export const STATUS_META: Record<
  ApplicationStatus,
  { color: string; emoji: string }
> = {
  Applied: { color: "#2196f3", emoji: "📤" },
  Interview: { color: "#9c27b0", emoji: "🗓️" },
  "Technical Test": { color: "#ff9800", emoji: "💻" },
  Offer: { color: "#4caf50", emoji: "🎉" },
  Accepted: { color: "#1b5e20", emoji: "✅" },
  Rejected: { color: "#f44336", emoji: "❌" },
  Ghosted: { color: "#9e9e9e", emoji: "👻" },
  Withdrawn: { color: "#795548", emoji: "🚪" },
};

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
  created_at: string;
  updated_at: string;
}

// "created" is written when the application is added, "status_changed" on a
// real move, "deleted" when it is deleted. Deleted applications keep their
// events (no company, title, notes or links), so the stats can still count them.
export type ApplicationEventType = "created" | "status_changed" | "deleted";

export interface ApplicationEvent {
  id: number;
  application_id: number; // no matching Application once it is deleted
  user_id: number;
  from_status: ApplicationStatus | null; // null for the creation event
  to_status: ApplicationStatus;
  event_type: ApplicationEventType;
  inferred: boolean; // backfilled from an application that predates the history
  created_at: string;
}

export interface CreateApplicationPayload {
  company_name: string;
  job_title: string;
  status: ApplicationStatus;
  date_applied: string;
  job_link?: string | null;
  linkedin_link?: string | null;
  notes?: string | null;
  follow_up_date?: string | null;
  cv_id?: number | null;
}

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
