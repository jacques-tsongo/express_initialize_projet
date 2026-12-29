import { Router } from "express";

const router = Router();

router.get("/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Express API is running",
    status: "OK",
  });
});

export default router;
