import type { NextFunction, Request, Response } from "express";
import { eventService } from "../event/event.service";
import sendResponse from "../../utils/sendResponse";
import { bookingService } from "./booking.service";

// book event Controller 
const bookEvent = async (req: Request, res: Response, next: NextFunction) => {
    try{
        const attendeeId = Number(req.user!.id);
        const booking = await bookingService.bookEventIntoDB(req.body, attendeeId);

        sendResponse(res, {
            statusCode: 201,
            success: true,
            message: "Tickets booked successfully",
            data: booking
        });


    } catch(er) {
        next(er)
    }
}

export const bookingController = {
    bookEvent
}