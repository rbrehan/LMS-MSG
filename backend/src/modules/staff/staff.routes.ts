import { Router } from "express";
import { requireAuth, requireStaffManagement } from "../../middleware/requireAuth";
import {
  getStaff,
  postStaff,
  putStaff,
  removeStaff,
  passwordReset
} from "./staff.controller";

const router = Router();

router.use(requireAuth);
router.use(requireStaffManagement);

router.get("/", getStaff);
router.post("/", postStaff);
router.put("/:id", putStaff);
router.delete("/:id", removeStaff);
router.post("/reset-password", passwordReset);

export default router;
