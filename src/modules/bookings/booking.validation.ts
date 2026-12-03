import { z } from "zod";

const createBookingValidationSchema = z.object({
  event_id: z
    .number({
      error: (issue) =>
        issue.input === undefined
          ? "Event ID is required"
          : "Event ID must be a number",
    })
    .int("Event ID must be an integer")
    .positive("Event ID must be a positive integer"),

  tickets_booked: z
    .number({
      error: (issue) =>
        issue.input === undefined
          ? "Tickets booked is required"
          : "Tickets booked must be a number",
    })
    .int("Tickets booked must be an integer")
    .min(1, "Must be at least 1"),
});

export const BookingValidations = {
  createBookingValidationSchema,
};