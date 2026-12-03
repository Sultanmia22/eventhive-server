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


// get single event route 
router.get("/:id", validateRequest(EventValidations.eventIdParamsSchema,'params'), eventController.getSingleEvent);


// update event route
router.patch(
  "/:id",
  auth(USER_ROLE.organizer),
  validateRequest(EventValidations.eventIdParamsSchema, "params"),
  validateRequest(EventValidations.updateEventValidationSchema, "body"),
  eventController.updateEvent
);


// delete event route
router.delete(
  "/:id",
  auth(USER_ROLE.organizer),
  validateRequest(EventValidations.eventIdParamsSchema, "params"),
  eventController.deleteEvent
);


export const eventRoute = router;
