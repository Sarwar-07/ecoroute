import { Router } from "express";
import verifyJWT from "../../middlewares/verifyJWT.js";
import {
  getMyNotificationsHandler,
  markAllNotificationsReadHandler,
  markNotificationReadHandler,
} from "./notification.controller.js";

const router = Router();

router.get("/", verifyJWT, getMyNotificationsHandler);
router.patch("/read-all", verifyJWT, markAllNotificationsReadHandler);
router.patch("/:id/read", verifyJWT, markNotificationReadHandler);

export default router;
