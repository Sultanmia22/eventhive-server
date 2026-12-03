import { pool } from "../../db";
import { AppError } from "../../errors/AppError";
import type { IEvent } from "../event/event.interface";
import type { BookEventPayload } from "./booking.interface";

const bookEventIntoDB = async (
  payload: BookEventPayload,
  attendeeId: number,
) => {
  const { event_id, tickets_booked } = payload;
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const eventResult = await client.query<IEvent>(
      `SELECT * FROM events 
      WHERE id = $1 FOR UPDATE`,
      [event_id]
    );

    if (eventResult.rowCount === 0) {
      throw new AppError(404, "Event not found");
    }

    const event = eventResult.rows[0]!;

    if (event?.organizer_id === attendeeId) {
      throw new AppError(403, "Organizers cannot book tickets for their own events");
    }

    if (new Date(event.date) < new Date()) {
      throw new AppError(400, "Cannot book tickets for an event that has already passed");
    }

    if (event.available_seats < tickets_booked) {
      throw new AppError(400, "Insufficient available seats for this event");
    }

    const total_price = (Number(event.price) * tickets_booked).toFixed(2);

    await client.query(
      `UPDATE events SET available_seats = available_seats - $1, updated_at = NOW() WHERE id = $2`,
      [tickets_booked, event_id]
    );

    const bookingResult = await client.query(
      `INSERT INTO bookings(event_id, attendee_id, tickets_booked, total_price, status)
       VALUES($1, $2, $3, $4, 'confirmed')
       RETURNING id, event_id, attendee_id, tickets_booked, total_price, status, created_at, updated_at`,
      [event_id, attendeeId, tickets_booked, total_price]
    );

    await client.query("COMMIT");
    return bookingResult.rows[0];

  } catch (er) {
    await client.query("ROLLBACK");
    throw er;
  } finally {
    client.release();
  }
};

export const bookingService = {
  bookEventIntoDB,
};