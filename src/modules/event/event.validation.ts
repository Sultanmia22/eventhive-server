import { z } from "zod";
const createEventValidationSchema = z.object({
  title: z
    .string("Title is required")
    .trim()
    .min(3, "Title must be at least 3 characters long")
    .max(255, "Title cannot exceed 255 characters"),

  description: z
    .string("Description is required")
    .trim()
    .min(10, "Description must be at least 10 characters long"),

  category: z
    .string("Category is required")
    .trim()
    .min(2, "Category is required"),

  date: z
    .string("Event date is required")
    .refine((val) => !isNaN(Date.parse(val)), {
      message: "Invalid date format (use ISO 8601 format, e.g., 2026-12-25T18:00:00Z)",
    }),

  location: z
    .string("Location is required")
    .trim()
    .min(2, "Location is required"),

  total_seats: z
    .number("Total seats must be a number")
    .int("Total seats must be an integer")
    .positive("Total seats must be greater than 0"),

  price: z
    .number("Price must be a number")
    .nonnegative("Price cannot be negative"),
});



// eventIdParamSchema
const eventIdParamsSchema = z.object({
  id: z
  .string()
  .trim()
  .regex(/^\d+$/, "Invalid event ID")
  .transform((val) => Number(val))
  .refine((num) => Number.isSafeInteger(num) && num > 0, {
      message: "Invalid event ID",
    }),
})

// EventUpdate Validation schema
const updateEventValidationSchema = createEventValidationSchema
  .partial()
  .refine(
    (data) => Object.values(data).some((v) => v !== undefined),
    { message: "At least one field is required to update" },
  );

export const EventValidations = {
  createEventValidationSchema,
  eventIdParamsSchema,
  updateEventValidationSchema
};