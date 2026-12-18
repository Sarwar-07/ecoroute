import { Router } from "express";
import verifyJWT from "../../middlewares/verifyJWT.js";

const router = Router();

router.get("/me", verifyJWT, (req, res) => {
  return res.status(200).json({
    success: true,
    user: req.user,
  });
});

export default router;
