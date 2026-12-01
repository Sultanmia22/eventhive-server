import type { NextFunction, Request, Response } from "express";
import sendResponse from "../../utils/sendResponse";
import { eventService } from "./event.service";

// Create Event Controller 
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

// Get All Events Controller;
const getAllEvents = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const events = await eventService.getAllEventsFromDB();
        sendResponse(res, {
            statusCode: 200,
            success: true,
            message: "Events retrieved successfully",
            data: events
        });
    } catch (error) {
        next(error);
    }
};

export const eventController = {
    createEvents,
    getAllEvents
}