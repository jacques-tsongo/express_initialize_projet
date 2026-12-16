import { Router } from "express";
import { HomeController } from "../controllers/HomeController.js";

const router = Router();

router.get("/", HomeController.welcome);
router.get("/home", HomeController.home);

export default router;
