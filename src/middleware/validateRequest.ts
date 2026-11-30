import type { NextFunction, Request, Response } from "express";
import type { ZodObject, ZodRawShape } from "zod";

export const validateRequest = (schema: ZodObject<ZodRawShape>) => {
    return async (req: Request, _res: Response, next: NextFunction) => {
        try{
            req.body = await schema.parseAsync(req.body)
            next()
        } catch(er){
            next(er)
        }
    }
}