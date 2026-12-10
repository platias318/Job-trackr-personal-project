import { Request, Response, Router } from "express";

import { isAuthenticated } from "../middleware/authMiddleware.js";
import {
  ApplicationLimitError,
  createApplication,
  deleteApplication,
  getApplicationsByUser,
  InvalidCVError,
  updateApplication,
} from "../services/application.service.js";
import { getEventsByUser } from "../services/applicationEvent.service.js";
import {
  ExtractionBusyError,
  extractJobDraft,
} from "../services/jobExtraction.service.js";
import {
  CreateApplicationPayload,
  ParseFailureCode,
  UpdateApplicationPayload,
} from "../types/application.types.js";
import { User } from "../types/user.types.js";
import { parseId } from "../utils/parseId.js";
import { createRateLimiter } from "../utils/rateLimit.js";
import {
  validateCreateApplication,
  validateUpdateApplication,
} from "../utils/validateApplication.js";
import { validateDescription } from "../utils/validateDescription.js";

const router = Router();

// The free AI quota is shared by everyone, so one user cannot use it all up.
const allowParse = createRateLimiter(5, 60_000);

// Our own per-user cap and the AI provider's quota are both 429, but they mean
// different things to the user, so the response names the one that was hit.
const tooManyRequests = (
  res: Response,
  code: ParseFailureCode,
  error: string,
): void => {
  res.status(429).json({ error, code });
};

router.use(isAuthenticated); //Need to be authenticated to reach all these endpoints below

router.get("/", async (req: Request, res: Response): Promise<void> => {
  const user = req.user as User;

  try {
    const applications = await getApplicationsByUser(user.id);
    res.json({ applications });
  } catch {
    res.status(500).json({ error: "Failed to fetch applications" });
  }
});

// The status history, including applications that were deleted. It is what
// lets the stats tab count outcomes the user no longer has rows for.
router.get("/events", async (req: Request, res: Response): Promise<void> => {
  const user = req.user as User;

  try {
    const events = await getEventsByUser(user.id);
    res.json({ events });
  } catch {
    res.status(500).json({ error: "Failed to fetch application history" });
  }
});

router.post("/", async (req: Request, res: Response): Promise<void> => {
  const user = req.user as User;
  const data = req.body as CreateApplicationPayload;

  const error = validateCreateApplication(data);
  if (error) {
    res.status(400).json({ error });
    return;
  }

  try {
    const application = await createApplication(user.id, {
      ...data,
      job_link: data.job_link || null,
      linkedin_link: data.linkedin_link || null,
      notes: data.notes || null,
      follow_up_date: data.follow_up_date || null,
      cv_id: data.cv_id ?? null,
    });
    res.status(201).json({ application });
  } catch (err) {
    if (err instanceof ApplicationLimitError || err instanceof InvalidCVError) {
      res.status(400).json({ error: err.message });
      return;
    }
    res.status(500).json({ error: "Failed to create application" });
  }
});

// Reads a pasted job description into form values. Saves nothing.
router.post(
  "/parse-description",
  async (req: Request, res: Response): Promise<void> => {
    const user = req.user as User;
    const { description } = (req.body ?? {}) as { description?: unknown };

    const error = validateDescription(description);
    if (error) {
      res.status(400).json({ error });
      return;
    }

    if (!allowParse(user.id)) {
      tooManyRequests(
        res,
        "rate_limited",
        "Too many requests, wait a minute",
      );
      return;
    }

    try {
      const draft = await extractJobDraft((description as string).trim());
      res.json({ draft });
    } catch (err) {
      if (err instanceof ExtractionBusyError) {
        tooManyRequests(res, "ai_busy", err.message);
        return;
      }
      console.error("Job description parsing failed:", err);
      res.status(502).json({ error: "Could not read the job description" });
    }
  },
);

router.put("/:id", async (req: Request, res: Response): Promise<void> => {
  const user = req.user as User;
  const data = req.body as UpdateApplicationPayload;
  const id = parseId(req.params.id as string);
  if (!id) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }

  const error = validateUpdateApplication(data);
  if (error) {
    res.status(400).json({ error });
    return;
  }

  try {
    const application = await updateApplication(id, user.id, data);
    if (!application) {
      res.status(404).json({ error: "Application not found" });
      return;
    }
    res.json({ application });
  } catch (err) {
    if (err instanceof InvalidCVError) {
      res.status(400).json({ error: err.message });
      return;
    }
    res.status(500).json({ error: "Failed to update application" });
  }
});

router.delete("/:id", async (req: Request, res: Response): Promise<void> => {
  const user = req.user as User;
  const id = parseId(req.params.id as string);
  if (!id) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }

  try {
    const deleted = await deleteApplication(id, user.id);
    if (!deleted) {
      res.status(404).json({ error: "Application not found" });
      return;
    }
    res.json({ message: "Application deleted" });
  } catch {
    res.status(500).json({ error: "Failed to delete application" });
  }
});

export default router;
