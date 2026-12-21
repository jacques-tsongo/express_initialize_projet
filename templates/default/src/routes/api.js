import { Router } from "express";

const router = Router();

router.get("/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "L'API Express fonctionne.",
    status: "OK",
  });
});

export default router;
