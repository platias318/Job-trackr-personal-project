import { Request, Response, Router } from "express";

import { isAuthenticated } from "../middleware/authMiddleware.js";
import {
  getStatusLayout,
  saveStatusLayout,
} from "../services/statusLayout.service.js";
import { User } from "../types/user.types.js";
import { validateStatusLayout } from "../utils/validateStatusLayout.js";

const router = Router();

router.use(isAuthenticated);

router.get("/status-layout", async (req: Request, res: Response) => {
  const user = req.user as User;

  try {
    const layout = await getStatusLayout(user.id);
    res.json({ layout });
  } catch {
    res.status(500).json({ error: "Failed to fetch the status layout" });
  }
});

router.patch("/status-layout", async (req: Request, res: Response) => {
  const user = req.user as User;
  const layout = (req.body ?? {}).layout;

  const error = validateStatusLayout(layout);
  if (error) {
    res.status(400).json({ error });
    return;
  }

  try {
    const saved = await saveStatusLayout(user.id, layout);
    res.json({ layout: saved });
  } catch {
    res.status(500).json({ error: "Failed to save the status layout" });
  }
});

export default router;
