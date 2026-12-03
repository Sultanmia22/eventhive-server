import type { NextFunction, Request, Response } from "express";
import type { ZodObject, ZodRawShape } from "zod";

type ValidationSource = "body" | "params" | "query";

export const validateRequest = (
  schema: ZodObject<ZodRawShape>,
  source: ValidationSource = "body"
) => {
  return async (req: Request, _res: Response, next: NextFunction) => {
    try {
      const data = source === "params" ? req.params : source === "query" ? req.query : req.body;
      const parsed = await schema.parseAsync(data);
      
      if (source === "params") req.params = parsed as Record<string, string>;
      else if (source === "query") req.query = parsed as Record<string, string | string[]>;
      else req.body = parsed;
      
      next();
    } catch (er) {
      next(er);
    }
  };
};