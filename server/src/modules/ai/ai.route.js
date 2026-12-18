import { Router } from "express";
import { chatWithAssistantHandler } from "./ai.controller.js";

const router = Router();

router.post("/chat", chatWithAssistantHandler);

export default router;
