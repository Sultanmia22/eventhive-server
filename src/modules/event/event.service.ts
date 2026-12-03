import { pool } from "../../db";
import { AppError } from "../../errors/AppError";
import type {
  ICreateEventPayload,
  IEvent,
  IEventFilterQuery,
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



export const eventService = {
  createEventIntoDB,
  getAllEventsFromDB,
  getSingleEventFromDB,
};
