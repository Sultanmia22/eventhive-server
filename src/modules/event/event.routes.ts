import { Router } from "express";
import { eventController } from "./event.controller";
import { auth } from "../../middleware/auth.middleware";
import { USER_ROLE } from "../../constants/role";
import { validateRequest } from "../../middleware/validateRequest";
import { EventValidations } from "./event.validation";

const router = Router();

router.post(
  "/",
  auth(USER_ROLE.organizer),
  validateRequest(EventValidations.createEventValidationSchema),
  eventController.createEvents,
);

router.get(
  "/",
  eventController.getAllEvents,
);

export const eventRoute = router;
