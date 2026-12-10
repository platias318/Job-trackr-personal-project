import axios from "axios";

import type {
  Application,
  ApplicationEvent,
  CreateApplicationPayload,
  JobDraft,
  ParseFailureCode,
  UpdateApplicationPayload,
} from "@/types/application.types";

import api from "./api";

// A parse failure the paste box can explain. `reason` is `null` when the cause
// is unknown, so the UI falls back to its generic message.
export class ParseDescriptionError extends Error {
  reason: ParseFailureCode | null;

  constructor(reason: ParseFailureCode | null) {
    super("Failed to parse the job description");
    this.name = "ParseDescriptionError";
    this.reason = reason;
  }
}

// The API puts the reason in `code` on a 429; anything else is not explainable.
const parseFailureReason = (err: unknown): ParseFailureCode | null => {
  if (!axios.isAxiosError(err)) return null;
  const code = (err.response?.data as { code?: unknown } | undefined)?.code;
  return code === "rate_limited" || code === "ai_busy" ? code : null;
};

export const applicationService = {
  getAll: async (): Promise<Application[]> => {
    const res = await api.get<{ applications: Application[] }>(
      "/api/applications",
    );
    return res.data.applications;
  },
  getEvents: async (): Promise<ApplicationEvent[]> => {
    const res = await api.get<{ events: ApplicationEvent[] }>(
      "/api/applications/events",
    );
    return res.data.events;
  },
  create: async (payload: CreateApplicationPayload): Promise<Application> => {
    try {
      const res = await api.post<{ application: Application }>(
        "/api/applications",
        payload,
      );
      return res.data.application;
    } catch (err: unknown) {
      if (axios.isAxiosError(err)) {
        throw new Error(
          err.response?.data?.error ?? "Failed to create application",
        );
      }
      throw new Error("Failed to create application");
    }
  },
  parseDescription: async (description: string): Promise<JobDraft> => {
    try {
      const res = await api.post<{ draft: JobDraft }>(
        "/api/applications/parse-description",
        { description },
      );
      return res.data.draft;
    } catch (err: unknown) {
      throw new ParseDescriptionError(parseFailureReason(err));
    }
  },
  update: async (
    id: number,
    payload: UpdateApplicationPayload,
  ): Promise<Application> => {
    try {
      const res = await api.put<{ application: Application }>(
        `/api/applications/${id}`,
        payload,
      );
      return res.data.application;
    } catch (err: unknown) {
      if (axios.isAxiosError(err)) {
        throw new Error(
          err.response?.data?.error ?? "Failed to update application",
        );
      }
      throw new Error("Failed to update application");
    }
  },
  delete: async (id: number): Promise<void> => {
    await api.delete(`/api/applications/${id}`);
  },
};
