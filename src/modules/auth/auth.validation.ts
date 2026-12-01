import { z } from "zod";

const signupValidationSchema = z.object({
  name: z.string("Name is required").trim().min(1, "Name is required"),
  email: z.string("Email is required").email("Invalid email address"),
  password: z
    .string("Password is required")
    .min(6, "Password must be at least 6 characters"),
  role: z.enum(["attendee", "organizer"]).optional(),
});

const loginValidationSchema = z.object({
  email: z.string("Email is required").email("Invalid email address"),
  password: z.string("Password is required").min(1, "Password is required"),
});

export const AuthValidations = {
  signupValidationSchema,
  loginValidationSchema,
};