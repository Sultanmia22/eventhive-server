import { pool } from "../../db";
import type { ICreateEventPayload } from "./event.interface";

const createEventIntoDB = async (payload: ICreateEventPayload, organizerId: number) => {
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
    ]

    const result = await pool.query(query, eventValues)

    const evnetData = result.rows[0]

    return evnetData
};


const getAllEventsFromDB = async () => {
  const result = await pool.query(`
      SELECT * FROM events
    `)

  console.log("All Events:", result.rows);
  return result.rows;
}

export const eventService = {
  createEventIntoDB,
  getAllEventsFromDB
}