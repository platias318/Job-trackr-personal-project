import { useCallback, useEffect, useState } from "react";

import { applicationService } from "@/services/application.service";
import {
  type Application,
  type ApplicationStatus,
  type CreateApplicationPayload,
  MAX_APPLICATIONS,
  type UpdateApplicationPayload,
} from "@/types/application.types";

export const useApplications = () => {
  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetch = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await applicationService.getAll();
      setApplications(data);
    } catch {
      setError("Dashboard.ApplicationsTab.loadFailed");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetch();
  }, [fetch]);

  const create = async (payload: CreateApplicationPayload) => {
    const newApp = await applicationService.create(payload);
    setApplications((prev) => [newApp, ...prev]);
  };

  const update = async (id: number, payload: UpdateApplicationPayload) => {
    const updated = await applicationService.update(id, payload);
    setApplications((prev) => prev.map((a) => (a.id === id ? updated : a)));
    return updated;
  };

  const remove = async (id: number) => {
    await applicationService.delete(id);
    setApplications((prev) => prev.filter((a) => a.id !== id));
  };

  // Board drag-and-drop: moves the card optimistically, then rolls the status
  // back if the API refuses. Only the status is sent — the board never invents
  // a follow-up date, that stays a decision for the edit form.
  const moveToStatus = async (id: number, status: ApplicationStatus) => {
    const target = applications.find((a) => a.id === id);
    if (!target || target.status === status) return null;

    setApplications((prev) =>
      prev.map((a) => (a.id === id ? { ...a, status } : a)),
    );

    try {
      const updated = await applicationService.update(id, { status });
      if (updated) {
        setApplications((prev) =>
          prev.map((a) => (a.id === id ? updated : a)),
        );
      }
      return updated;
    } catch (error) {
      setApplications((prev) =>
        prev.map((a) => (a.id === id ? { ...a, status: target.status } : a)),
      );
      throw error;
    }
  };

  const filterByStatus = (status: ApplicationStatus | "All") =>
    status === "All"
      ? applications
      : applications.filter((a) => a.status === status);

  return {
    applications,
    loading,
    error,
    refetch: fetch,
    create,
    update,
    remove,
    moveToStatus,
    filterByStatus,
    atLimit: applications.length >= MAX_APPLICATIONS,
    limit: MAX_APPLICATIONS,
  };
};
