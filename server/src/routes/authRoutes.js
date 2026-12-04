import { Router } from "express";
import { createSession, getSession } from "../controllers/auth.js";
import { authenticate } from "../middleware/authenticate.js";

const router = Router();

router.post("/login", createSession);
router.get("/me", authenticate, getSession);

export default router;
