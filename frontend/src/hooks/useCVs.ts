import { useCallback, useEffect, useState } from "react";

import { cvService } from "@/services/cv.service";
import {
  type CreateCVPayload,
  type CV,
  MAX_CVS,
  type UpdateCVPayload,
} from "@/types/cv.types";

export const useCVs = () => {
  const [cvs, setCVs] = useState<CV[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetch = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await cvService.getAll();
      setCVs(data);
    } catch {
      setError("Dashboard.CVTab.loadFailed");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetch();
  }, [fetch]);

  const create = async (payload: CreateCVPayload) => {
    const newCV = await cvService.create(payload);
    setCVs((prev) => [newCV, ...prev]);
  };

  const update = async (id: number, payload: UpdateCVPayload) => {
    const updated = await cvService.update(id, payload);
    setCVs((prev) => prev.map((cv) => (cv.id === id ? updated : cv)));
  };

  const replaceFile = async (id: number, file: File) => {
    const updated = await cvService.replaceFile(id, file);
    setCVs((prev) => prev.map((cv) => (cv.id === id ? updated : cv)));
  };

  const remove = async (id: number) => {
    await cvService.delete(id);
    setCVs((prev) => prev.filter((cv) => cv.id !== id));
  };

  return {
    cvs,
    loading,
    error,
    refetch: fetch,
    create,
    update,
    replaceFile,
    remove,
    atLimit: cvs.length >= MAX_CVS,
    count: cvs.length,
    limit: MAX_CVS,
  };
};
