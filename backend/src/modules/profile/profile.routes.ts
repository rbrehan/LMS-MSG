import { Router } from "express";
import { requireAuth } from "../../middleware/requireAuth";
import {
  getMyProfile,
  updateMyProfile,
} from "./profile.controller";

const router = Router();

router.use(requireAuth);

router.get("/me", getMyProfile);
router.put("/me", updateMyProfile);

export default router;