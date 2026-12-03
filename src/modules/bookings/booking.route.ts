import { Router } from "express";
import { USER_ROLE } from "../../constants/role";
import { auth } from "../../middleware/auth.middleware";
import { bookingController } from "./booking.controller";
import { validateRequest } from "../../middleware/validateRequest";
import { BookingValidations } from "./booking.validation";
const router = Router();

// book event route
router.post(
  "/",
  auth(USER_ROLE.attendee, USER_ROLE.organizer),
  validateRequest(BookingValidations.createBookingValidationSchema),
  bookingController.bookEvent
);

// get user bookings route
router.get(
  "/",
  auth(USER_ROLE.attendee, USER_ROLE.organizer),
  bookingController.getUserBookings
);

// cancel booking route
router.patch(
  "/:id/cancel",
  auth(USER_ROLE.attendee, USER_ROLE.organizer),
  validateRequest(BookingValidations.bookingIdParamsSchema, "params"),
  bookingController.cancelBooking
);


export const bookingRoute = router;