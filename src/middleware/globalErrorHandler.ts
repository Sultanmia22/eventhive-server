import type { ErrorRequestHandler } from "express";
import { ZodError } from "zod";
import { AppError } from "../errors/AppError";

export const globalErrorHandler: ErrorRequestHandler = (
  err,
  _req,
  res,
  _next,
) => {
  let statusCode = 500;
  let message = "Internal Server Error";
  let errors: { field: string; message: string }[] | undefined;

  if (err instanceof AppError) {
    statusCode = err.statusCode;
    message = err.message;
  } else if (err instanceof ZodError) {
    statusCode = 400;
    message = "Validation failed";
    errors = err.issues.map((issue) => ({
      field: String(issue.path[issue.path.length - 1] ?? issue.path.join(".")),
      message: issue.message,
    }));
  } else if (err instanceof Error) {
    message = err.message;
  }

  console.error(err);

  res.status(statusCode).json({
    success: false,
    message,
    ...(errors && { errors }),
  });
};
