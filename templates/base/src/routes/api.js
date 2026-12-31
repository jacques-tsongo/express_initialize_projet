import { Router } from "express";
import { UserController } from "../controllers/UserController.js";
// @inject:api-imports

const router = Router();

const userValidators = {
  list: [],
  create: [],
  update: [],
};
// @inject:api-user-validators

router.get("/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Express API is running",
    status: "OK",
  });
});

router.get("/users", ...userValidators.list, UserController.index);
router.get("/users/:id", UserController.show);
router.post("/users", ...userValidators.create, UserController.create);
router.put("/users/:id", ...userValidators.update, UserController.update);
router.delete("/users/:id", UserController.destroy);

export default router;
