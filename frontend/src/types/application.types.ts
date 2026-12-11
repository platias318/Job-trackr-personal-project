// Keep in sync with MAX_APPLICATIONS in backend/src/types/application.types.ts
export const MAX_APPLICATIONS = 20;

// Canonical pipeline order. A status is code-owned: users can hide or reorder
// columns, but cannot rename or add statuses.
export const APPLICATION_STATUSES = [
  "Applied",
  "Online Assessment",
  "Phone Screen",
  "Technical Test",
  "Interview",
  "Final Interview",
  "Offer",
  "Negotiation",
  "Accepted",
  "Rejected",
  "Ghosted",
  "Declined",
  "Withdrawn",
] as const;

export type ApplicationStatus = (typeof APPLICATION_STATUSES)[number];

// The statuses that existed before the fixed list was expanded. They are the
// defaults a user sees the first time, so the board does not suddenly grow.
export const DEFAULT_VISIBLE_STATUSES: ApplicationStatus[] = [
  "Applied",
  "Technical Test",
  "Interview",
  "Offer",
  "Accepted",
  "Rejected",
  "Ghosted",
  "Withdrawn",
];

export const STATUS_TRANSLATION_KEYS: Record<
  //Need this for the i18n translation
  ApplicationStatus | "All",
  string
> = {
  All: "all",
  Applied: "applied",
  "Online Assessment": "onlineAssessment",
  "Phone Screen": "phoneScreen",
  "Technical Test": "technicalTest",
  Interview: "interview",
  "Final Interview": "finalInterview",
  Offer: "offer",
  Negotiation: "negotiation",
  Accepted: "accepted",
  Rejected: "rejected",
  Ghosted: "ghosted",
  Declined: "declined",
  Withdrawn: "withdrawn",
};

export const STATUS_META: Record<
  ApplicationStatus,
  { color: string; emoji: string }
> = {
  Applied: { color: "#2196f3", emoji: "📤" },
  "Online Assessment": { color: "#00bcd4", emoji: "📝" },
  "Phone Screen": { color: "#009688", emoji: "📞" },
  "Technical Test": { color: "#ff9800", emoji: "💻" },
  Interview: { color: "#9c27b0", emoji: "🗓️" },
  "Final Interview": { color: "#673ab7", emoji: "🎯" },
  Offer: { color: "#4caf50", emoji: "🎉" },
  Negotiation: { color: "#ffc107", emoji: "🤝" },
  Accepted: { color: "#1b5e20", emoji: "✅" },
  Rejected: { color: "#f44336", emoji: "❌" },
  Ghosted: { color: "#9e9e9e", emoji: "👻" },
  Declined: { color: "#b71c1c", emoji: "🚫" },
  Withdrawn: { color: "#795548", emoji: "🚪" },
};

// How a status classifies in the stats and where it sits in the pipeline
// (higher rank = further along). Single source of truth for the Open /
// Responded / Interview / Offer groups and for the stage sorts.
export interface StatusTraits {
  open: boolean;
  responded: boolean;
  interview: boolean;
  offer: boolean;
  followUp: boolean;
  rank: number;
}

export const STATUS_TRAITS: Record<ApplicationStatus, StatusTraits> = {
  Applied: {
    open: true,
    responded: false,
    interview: false,
    offer: false,
    followUp: false,
    rank: 4,
  },
  "Online Assessment": {
    open: true,
    responded: true,
    interview: false,
    offer: false,
    followUp: true,
    rank: 5,
  },
  "Phone Screen": {
    open: true,
    responded: true,
    interview: true,
    offer: false,
    followUp: true,
    rank: 6,
  },
  "Technical Test": {
    open: true,
    responded: true,
    interview: true,
    offer: false,
    followUp: true,
    rank: 7,
  },
  Interview: {
    open: true,
    responded: true,
    interview: true,
    offer: false,
    followUp: true,
    rank: 8,
  },
  "Final Interview": {
    open: true,
    responded: true,
    interview: true,
    offer: false,
    followUp: true,
    rank: 9,
  },
  Offer: {
    open: true,
    responded: true,
    interview: true,
    offer: true,
    followUp: true,
    rank: 10,
  },
  Negotiation: {
    open: true,
    responded: true,
    interview: true,
    offer: true,
    followUp: true,
    rank: 11,
  },
  Accepted: {
    open: false,
    responded: true,
    interview: true,
    offer: true,
    followUp: false,
    rank: 13,
  },
  Rejected: {
    open: false,
    responded: true,
    interview: false,
    offer: false,
    followUp: false,
    rank: 3,
  },
  Ghosted: {
    open: false,
    responded: false,
    interview: false,
    offer: false,
    followUp: false,
    rank: 2,
  },
  Declined: {
    open: false,
    responded: true,
    interview: true,
    offer: true,
    followUp: false,
    rank: 12,
  },
  Withdrawn: {
    open: false,
    responded: false,
    interview: false,
    offer: false,
    followUp: false,
    rank: 1,
  },
};

// A user's board layout. Hidden statuses keep their position, so re-ticking one
// puts it back where the user left it.
export interface StatusLayoutEntry {
  status: ApplicationStatus;
  visible: boolean;
}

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
