import type { NextFunction, Request, Response } from "express";
import sendResponse from "../../utils/sendResponse";
import { eventService } from "./event.service";

const createEvents = async (req: Request, res: Response, next: NextFunction) => {
    try{
        const organizerId = Number(req.user!.id);
        const event = await eventService.createEventIntoDB(req.body, organizerId) ;

        sendResponse(res,{
            statusCode: 201,
            success: true,
            message: "Event created successfully",
            data: event
        });
        
    } catch(er){
        next(er)
    }
}

export const eventController = {
    createEvents
}