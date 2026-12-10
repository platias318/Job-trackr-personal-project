import {
  MAX_DESCRIPTION_LENGTH,
  MIN_DESCRIPTION_LENGTH,
} from "../types/application.types.js";

export const validateDescription = (value: unknown): string | null => {
  if (typeof value !== "string") return "Job description is required";

  const length = value.trim().length;
  if (length < MIN_DESCRIPTION_LENGTH) return "Job description is too short";
  if (length > MAX_DESCRIPTION_LENGTH) return "Job description is too long";

  return null;
};
