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

// get user bookings controller
const getUserBookings = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const attendeeId = Number(req.user!.id);
        const bookings = await bookingService.getUserBookingsFromDB(attendeeId);

        sendResponse(res, {
            statusCode: 200,
            success: true,
            message: "Bookings retrieved successfully",
            data: bookings
        });
    } catch (er) {
        next(er);
    }
};

// cancel booking controller
const cancelBooking = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const bookingId = Number(req.params.id);
        const attendeeId = Number(req.user!.id);

        const booking = await bookingService.cancelBookingIntoDB(bookingId, attendeeId);

        sendResponse(res, {
            statusCode: 200,
            success: true,
            message: "Booking cancelled successfully",
            data: booking
        });
    } catch (er) {
        next(er);
    }
};

export const bookingController = {
    bookEvent,
    getUserBookings,
    cancelBooking,
}