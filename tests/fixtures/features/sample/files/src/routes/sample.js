import { Router } from "express";

const router = Router();

router.get("/", (req, res) => {
  res.json({ feature: "sample" });
});

export default router;
