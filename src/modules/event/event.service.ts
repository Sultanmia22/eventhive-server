import { pool } from "../../db";
import { AppError } from "../../errors/AppError";
import type {
  ICreateEventPayload,
  IEvent,
  IEventFilterQuery,
  IUpdateEventPayload,
} from "./event.interface";

const createEventIntoDB = async (
  payload: ICreateEventPayload,
  organizerId: number,
) => {
  const { title, description, category, date, location, total_seats, price } =
    payload;

  const query = `
        INSERT INTO events(
        title, description, category, date, location,
        total_seats, available_seats, price, organizer_id
        )

        VALUES($1, $2, $3, $4, $5, $6, $7, $8, $9)

        RETURNING *
    `;

  const eventValues = [
    title,
    description,
    category,
    date,
    location,
    total_seats,
    total_seats,
    price,
    organizerId,
  ];

  const result = await pool.query(query, eventValues);

  const evnetData = result.rows[0];

  return evnetData;
};

const getAllEventsFromDB = async (payload: IEventFilterQuery) => {
  const { search } = payload;

  const whereClause = search?.trim()
    ? "WHERE title ILIKE $1 OR description ILIKE $1"
    : "";

  const query = `
    SELECT * FROM events
    ${whereClause}
    ORDER BY created_at DESC;
  `;

  const values = search?.trim() ? [`%${search}%`] : [];

  const result = await pool.query<IEvent>(query, values);

  return result.rows;
};

const getSingleEventFromDB = async (eventId: number) => {
  const query = `
  SELECT 
  e.id, e.title, e.description, e.category, e.date, e.location, 
  e.total_seats, e.available_seats, e.price, e.organizer_id,
  json_build_object(
    'id', u.id,
    'name', u.name,
    'email', u.email  
  ) AS organizer,
   e.created_at, e.updated_at
   FROM events e
   INNER JOIN users u ON e.organizer_id = u.id
   WHERE e.id = $1;
  `;

  const result = await pool.query(query, [eventId]);

  if (result.rowCount === 0) {
    throw new AppError(404, "Event not found");
  }

  return result.rows[0];
};

const updateEventIntoDB = async (
  eventId: number,
  payload: IUpdateEventPayload,
  organizerId: number,
) => {

  const findQuery = `
    SELECT * FROM events 
    WHERE id = $1
  `

  const findResult = await pool.query(findQuery, [eventId]);

  if(findResult.rowCount === 0) {
    throw new AppError(404, "Event not found");
  }


  const event = findResult.rows[0];

  if(event.organizer_id !== organizerId) {
    throw new AppError(403, "You are not authorized to update this event");
  }


  let newAvailableSeats: number | null = null;

  if(payload.total_seats !== undefined) {
    const soldQuery = `
    SELECT COALESCE(SUM(tickets_booked), 0)::INT AS sold_tickets

    FROM bookings

    WHERE event_id = $1 
    AND status = 'confirmed';
    `

    const soldResult = await pool.query(soldQuery, [eventId]);

    const soldTickets = soldResult.rows[0].sold_tickets;

    if (payload.total_seats < soldTickets) {
      throw new AppError(
        400,
        "total_seats cannot be less than tickets already sold",
      );
    };

    newAvailableSeats = payload.total_seats - soldTickets;
  }

   const updateQuery = `
    UPDATE events
    SET
      title           = COALESCE($1, title),
      description     = COALESCE($2, description),
      category        = COALESCE($3, category),
      date            = COALESCE($4, date),
      location        = COALESCE($5, location),
      total_seats     = COALESCE($6::int, total_seats),
      available_seats = COALESCE($7::int, available_seats),
      price           = COALESCE($8::numeric, price),
      updated_at      = NOW()
    WHERE id = $9
    RETURNING *
  `;


  const values = [
    payload.title ?? null,
    payload.description ?? null,
    payload.category ?? null,
    payload.date ?? null,
    payload.location ?? null,
    payload.total_seats ?? null,
    newAvailableSeats,
    payload.price ?? null,
    eventId,
  ];

   const updateResult = await pool.query<IEvent>(updateQuery, values);


   return updateResult.rows[0] as IEvent;

};

const deleteEventIntoDB = async (eventId: number, organizerId: number) => {

  const findQuery = `
    SELECT * FROM events
    WHERE id = $1
  `;

  const findResult = await pool.query(findQuery, [eventId]);

  if (findResult.rowCount === 0) {
    throw new AppError(404, "Event not found");
  }

  const event = findResult.rows[0];

  if (event.organizer_id !== organizerId) {
    throw new AppError(403, "You are not authorized to delete this event");
  }

  const bookingQuery = `
    SELECT COUNT(*)::INT AS confirmed_count
    FROM bookings
    WHERE event_id = $1
    AND status = 'confirmed'
  `;

  const bookingResult = await pool.query(bookingQuery, [eventId]);

  const confirmedCount = bookingResult.rows[0].confirmed_count;

  if (confirmedCount > 0) {
    throw new AppError(400, "Cannot delete event with confirmed bookings");
  }

  const deleteQuery = `
    DELETE FROM events
    WHERE id = $1
  `;

  await pool.query(deleteQuery, [eventId]);
};

export const eventService = {
  createEventIntoDB,
  getAllEventsFromDB,
  getSingleEventFromDB,
  updateEventIntoDB,
  deleteEventIntoDB
};
