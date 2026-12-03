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

const getUserBookingsFromDB = async (attendeeId: number) => {
  const query = `
    SELECT
      b.id,
      json_build_object(
        'id', e.id,
        'title', e.title,
        'date', e.date,
        'location', e.location
      ) AS event,
      b.tickets_booked,
      b.total_price,
      b.status,
      b.created_at
    FROM bookings b
    INNER JOIN events e ON b.event_id = e.id
    WHERE b.attendee_id = $1
    ORDER BY b.created_at DESC
  `;

  const result = await pool.query(query, [attendeeId]);

  return result.rows;
};

const cancelBookingIntoDB = async (bookingId: number, attendeeId: number) => {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const findQuery = `
      SELECT b.id, b.event_id, b.attendee_id, b.tickets_booked, b.status, e.date AS event_date
      FROM bookings b
      INNER JOIN events e ON b.event_id = e.id
      WHERE b.id = $1
      FOR UPDATE
    `;

    const findResult = await client.query(findQuery, [bookingId]);

    if (findResult.rowCount === 0) {
      throw new AppError(404, "Booking not found");
    }

    const booking = findResult.rows[0];

    if (booking.attendee_id !== attendeeId) {
      throw new AppError(403, "You are not authorized to cancel this booking");
    }

    if (booking.status === "cancelled") {
      throw new AppError(409, "Booking is already cancelled");
    }

    if (new Date(booking.event_date) < new Date()) {
      throw new AppError(
        400,
        "Cannot cancel booking for an event that has already passed",
      );
    }

    const updateQuery = `
      UPDATE bookings
      SET status = 'cancelled',
          updated_at = NOW()
      WHERE id = $1
      RETURNING id, event_id, attendee_id, tickets_booked, total_price, status, created_at, updated_at
    `;

    const updateResult = await client.query(updateQuery, [bookingId]);

    await client.query(
      `UPDATE events
       SET available_seats = available_seats + $1,
           updated_at = NOW()
       WHERE id = $2`,
      [booking.tickets_booked, booking.event_id],
    );

    await client.query("COMMIT");

    return updateResult.rows[0];
  } catch (er) {
    await client.query("ROLLBACK");
    throw er;
  } finally {
    client.release();
  }
};

export const bookingService = {
  bookEventIntoDB,
  getUserBookingsFromDB,
  cancelBookingIntoDB,
};