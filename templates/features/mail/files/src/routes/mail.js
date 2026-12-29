import { Router } from "express";
import { mailService } from "../services/mailService.js";

const router = Router();

router.post("/mail/example", async (req, res, next) => {
  const { to, subject, text, html } = req.body ?? {};

  if (typeof to !== "string" || !to.trim() || typeof subject !== "string" || !subject.trim()) {
    return res.status(400).json({
      success: false,
      message: 'Les champs "to" et "subject" sont requis pour envoyer un e-mail.',
      status: 400,
    });
  }

  try {
    const service = req.app.get("mailService") ?? mailService;
    const result = await service.sendMail({ to, subject, text, html });
    return res.status(200).json({ success: true, data: result });
  } catch (error) {
    return next(error);
  }
});

export default router;
