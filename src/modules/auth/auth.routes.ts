import { Router } from "express";
import { authController } from "./auth.controller";
import { validateRequest } from "../../middleware/validateRequest";
import { AuthValidations } from "./auth.validation";

const router = Router();

router.post(
  "/signup",
  validateRequest(AuthValidations.signupValidationSchema),
  authController.createUser,
);
router.post(
  "/login",
  validateRequest(AuthValidations.loginValidationSchema),
  authController.loginUser,
);

export const authRoute = router;
