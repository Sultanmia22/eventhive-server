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
        const events = await eventService.getAllEventsFromDB(req.query);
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


// get single event controller 
const getSingleEvent = async (req: Request, res: Response, next: NextFunction) => {
    try{
        const eventId = Number(req.params.id);
        const singleEvent = await eventService.getSingleEventFromDB(eventId);

        sendResponse(res, {
            statusCode: 200,
            success: true,
            message: "Event retrieved successfully",
            data: singleEvent
        });
    } catch(er) {
        next(er)
    }
}


// update event controller 

const updateEvent = async (req: Request, res: Response, next: NextFunction) => {
    try{
        const eventId = Number(req.params.id);
        const organizerId = Number(req.user!.id);
        const updatedEvent = await eventService.updateEventIntoDB(eventId, req.body, organizerId);

      sendResponse(res, {
            statusCode: 200,
            success: true,
            message: "Event updated successfully",
            data: updatedEvent
        });

    } catch (er) {
        next(er);
    }
};

// delete event controller
const deleteEvent = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const eventId = Number(req.params.id);
        const organizerId = Number(req.user!.id);

        await eventService.deleteEventIntoDB(eventId, organizerId);

        sendResponse(res, {
            statusCode: 200,
            success: true,
            message: "Event deleted successfully",
            data: null,
        });
    } catch (er) {
        next(er);
    }
};

export const eventController = {
    createEvents,
    getAllEvents,
    getSingleEvent,
    updateEvent,
    deleteEvent
};
   
