import { Router } from "express";
import {
  registerPushToken,
  unregisterPushToken,
} from "../controllers/notificationController";

const router = Router();

router.post("/push/token", registerPushToken);
router.delete("/push-token", unregisterPushToken);

export default router;
