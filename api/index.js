// src/app.ts
import express from "express";
import cors from "cors";

// src/db/index.ts
import { Pool } from "pg";

// src/config/index.ts
import dotenv from "dotenv";
import path from "path";
dotenv.config({
  path: path.join(process.cwd(), ".env")
});
var config = {
  port: process.env.PORT,
  connection_string: process.env.DATABASE_URL,
  jwt_secret: process.env.JWT_SECRET,
  jwt_expires_in: process.env.JWT_EXPIRES_IN
};
var config_default = config;

// src/db/index.ts
var pool = new Pool({
  connectionString: config_default.connection_string
});
var initDB = async () => {
  try {
    await pool.query(`
  CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    role VARCHAR(20) NOT NULL DEFAULT 'attendee' CHECK (role IN ('attendee', 'organizer')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  );
`);
    await pool.query(`
      CREATE TABLE IF NOT EXISTS events(
      id SERIAL PRIMARY KEY,
      title VARCHAR(255) NOT NULL,
      description TEXT NOT NULL,
      category VARCHAR(100) NOT NULL,
      date TIMESTAMPTZ NOT NULL,
      location VARCHAR(255) NOT NULL,
      total_seats INTEGER NOT NULL CHECK (total_seats > 0),
      available_seats INTEGER NOT NULL CHECK(available_seats >= 0 AND available_seats <= total_seats),
      price NUMERIC(10, 2) NOT NULL CHECK (price >= 0),
      organizer_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
  `);
    await pool.query(`
      CREATE TABLE IF NOT EXISTS bookings (
        id SERIAL PRIMARY KEY,
        event_id INTEGER NOT NULL REFERENCES events(id) ON DELETE CASCADE,
        attendee_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        tickets_booked INTEGER NOT NULL CHECK (tickets_booked > 0),
        total_price NUMERIC(10, 2) NOT NULL CHECK (total_price >= 0),
        status VARCHAR(20) NOT NULL DEFAULT 'confirmed' CHECK (status IN ('confirmed', 'cancelled')),
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);
    console.log("Database Connected!!");
  } catch (er) {
    if (er instanceof Error) {
      console.log("Database Error : ", er.message);
    } else {
      console.log("This is Database Errror");
    }
  }
};

// src/middleware/globalErrorHandler.ts
import { ZodError } from "zod";

// src/errors/AppError.ts
var AppError = class extends Error {
  statusCode;
  constructor(statusCode, message) {
    super(message);
    this.statusCode = statusCode;
  }
};

// src/middleware/globalErrorHandler.ts
var globalErrorHandler = (err, _req, res, _next) => {
  let statusCode = 500;
  let message = "Internal Server Error";
  let errors;
  if (err instanceof AppError) {
    statusCode = err.statusCode;
    message = err.message;
  } else if (err instanceof ZodError) {
    statusCode = 400;
    message = "Validation failed";
    errors = err.issues.map((issue) => ({
      field: String(issue.path[issue.path.length - 1] ?? issue.path.join(".")),
      message: issue.message
    }));
  } else if (err instanceof Error) {
    message = err.message;
  }
  console.error(err);
  res.status(statusCode).json({
    success: false,
    message,
    ...errors && { errors }
  });
};

// src/modules/auth/auth.routes.ts
import { Router } from "express";

// src/modules/auth/auth.service.ts
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
var createUserIntoDB = async (payload) => {
  const { name, email, password, role } = payload;
  const existing = await pool.query(`SELECT id FROM users WHERE email = $1`, [
    email
  ]);
  if (existing.rows.length > 0) {
    throw new AppError(409, "Email already registered");
  }
  const hashPassword = await bcrypt.hash(password, 10);
  const result = await pool.query(
    `
         INSERT INTO users (name, email, password, role)
         VALUES($1, $2, $3, COALESCE($4,'attendee')) 
         RETURNING *
        `,
    [name, email, hashPassword, role]
  );
  delete result.rows[0].password;
  return result.rows[0];
};
var loginUser = async (payload) => {
  const { email, password } = payload;
  const result = await pool.query(
    `
            SELECT * FROM users 
            WHERE email=$1
        `,
    [email]
  );
  const user = result.rows[0];
  if (!user) {
    throw new AppError(401, "Invalid email or password");
  }
  const isPasswordMatched = await bcrypt.compare(password, user.password);
  if (!isPasswordMatched) {
    throw new AppError(401, "Invalid email or password");
  }
  const jwtPayload = {
    id: user.id,
    role: user.role
  };
  const token = jwt.sign(jwtPayload, config_default.jwt_secret, {
    expiresIn: config_default.jwt_expires_in
  });
  return {
    token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role
    }
  };
};
var authService = {
  createUserIntoDB,
  loginUser
};

// src/utils/sendResponse.ts
var sendResponse = (res, data) => {
  res.status(data.statusCode).json({
    success: data.success,
    message: data.message,
    data: data.data,
    error: data.error
  });
};
var sendResponse_default = sendResponse;

// src/modules/auth/auth.controller.ts
var createUser = async (req, res, next) => {
  try {
    const userData = req.body;
    const result = await authService.createUserIntoDB(userData);
    sendResponse_default(res, {
      statusCode: 201,
      success: true,
      message: "User registered successfully",
      data: result
    });
  } catch (er) {
    next(er);
  }
};
var loginUser2 = async (req, res, next) => {
  try {
    const loginData = req.body;
    const result = await authService.loginUser(loginData);
    sendResponse_default(res, {
      statusCode: 200,
      success: true,
      message: "Login successful",
      data: result
    });
  } catch (er) {
    next(er);
  }
};
var authController = {
  createUser,
  loginUser: loginUser2
};

// src/middleware/validateRequest.ts
var validateRequest = (schema, source = "body") => {
  return async (req, _res, next) => {
    try {
      const data = source === "params" ? req.params : source === "query" ? req.query : req.body;
      const parsed = await schema.parseAsync(data);
      if (source === "params") req.params = parsed;
      else if (source === "query") req.query = parsed;
      else req.body = parsed;
      next();
    } catch (er) {
      next(er);
    }
  };
};

// src/modules/auth/auth.validation.ts
import { z } from "zod";
var signupValidationSchema = z.object({
  name: z.string("Name is required").trim().min(1, "Name is required"),
  email: z.string("Email is required").email("Invalid email address"),
  password: z.string("Password is required").min(6, "Password must be at least 6 characters"),
  role: z.enum(["attendee", "organizer"]).optional()
});
var loginValidationSchema = z.object({
  email: z.string("Email is required").email("Invalid email address"),
  password: z.string("Password is required").min(1, "Password is required")
});
var AuthValidations = {
  signupValidationSchema,
  loginValidationSchema
};

// src/modules/auth/auth.routes.ts
var router = Router();
router.post(
  "/signup",
  validateRequest(AuthValidations.signupValidationSchema),
  authController.createUser
);
router.post(
  "/login",
  validateRequest(AuthValidations.loginValidationSchema),
  authController.loginUser
);
var authRoute = router;

// src/modules/event/event.routes.ts
import { Router as Router2 } from "express";

// src/modules/event/event.service.ts
var createEventIntoDB = async (payload, organizerId) => {
  const { title, description, category, date, location, total_seats, price } = payload;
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
    organizerId
  ];
  const result = await pool.query(query, eventValues);
  const evnetData = result.rows[0];
  return evnetData;
};
var getAllEventsFromDB = async (payload) => {
  const { search } = payload;
  const whereClause = search?.trim() ? "WHERE title ILIKE $1 OR description ILIKE $1" : "";
  const query = `
    SELECT * FROM events
    ${whereClause}
    ORDER BY created_at DESC;
  `;
  const values = search?.trim() ? [`%${search}%`] : [];
  const result = await pool.query(query, values);
  return result.rows;
};
var getSingleEventFromDB = async (eventId) => {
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
var updateEventIntoDB = async (eventId, payload, organizerId) => {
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
    throw new AppError(403, "You are not authorized to update this event");
  }
  let newAvailableSeats = null;
  if (payload.total_seats !== void 0) {
    const soldQuery = `
    SELECT COALESCE(SUM(tickets_booked), 0)::INT AS sold_tickets

    FROM bookings

    WHERE event_id = $1 
    AND status = 'confirmed';
    `;
    const soldResult = await pool.query(soldQuery, [eventId]);
    const soldTickets = soldResult.rows[0].sold_tickets;
    if (payload.total_seats < soldTickets) {
      throw new AppError(
        400,
        "total_seats cannot be less than tickets already sold"
      );
    }
    ;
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
    eventId
  ];
  const updateResult = await pool.query(updateQuery, values);
  return updateResult.rows[0];
};
var deleteEventIntoDB = async (eventId, organizerId) => {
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
var eventService = {
  createEventIntoDB,
  getAllEventsFromDB,
  getSingleEventFromDB,
  updateEventIntoDB,
  deleteEventIntoDB
};

// src/modules/event/event.controller.ts
var createEvents = async (req, res, next) => {
  try {
    const organizerId = Number(req.user.id);
    const event = await eventService.createEventIntoDB(req.body, organizerId);
    sendResponse_default(res, {
      statusCode: 201,
      success: true,
      message: "Event created successfully",
      data: event
    });
  } catch (er) {
    next(er);
  }
};
var getAllEvents = async (req, res, next) => {
  try {
    const events = await eventService.getAllEventsFromDB(req.query);
    sendResponse_default(res, {
      statusCode: 200,
      success: true,
      message: "Events retrieved successfully",
      data: events
    });
  } catch (error) {
    next(error);
  }
};
var getSingleEvent = async (req, res, next) => {
  try {
    const eventId = Number(req.params.id);
    const singleEvent = await eventService.getSingleEventFromDB(eventId);
    sendResponse_default(res, {
      statusCode: 200,
      success: true,
      message: "Event retrieved successfully",
      data: singleEvent
    });
  } catch (er) {
    next(er);
  }
};
var updateEvent = async (req, res, next) => {
  try {
    const eventId = Number(req.params.id);
    const organizerId = Number(req.user.id);
    const updatedEvent = await eventService.updateEventIntoDB(eventId, req.body, organizerId);
    sendResponse_default(res, {
      statusCode: 200,
      success: true,
      message: "Event updated successfully",
      data: updatedEvent
    });
  } catch (er) {
    next(er);
  }
};
var deleteEvent = async (req, res, next) => {
  try {
    const eventId = Number(req.params.id);
    const organizerId = Number(req.user.id);
    await eventService.deleteEventIntoDB(eventId, organizerId);
    sendResponse_default(res, {
      statusCode: 200,
      success: true,
      message: "Event deleted successfully",
      data: null
    });
  } catch (er) {
    next(er);
  }
};
var eventController = {
  createEvents,
  getAllEvents,
  getSingleEvent,
  updateEvent,
  deleteEvent
};

// src/middleware/auth.middleware.ts
import jwt2 from "jsonwebtoken";
var auth = (...allowedRoles) => {
  return (req, res, next) => {
    const authHeader = req.headers.authorization;
    if (!authHeader) {
      throw new AppError(401, "Unauthorized: Missing token");
    }
    const token = authHeader.startsWith("Bearer ") ? authHeader.split(" ")[1] : authHeader;
    if (!token) {
      throw new AppError(401, "Unauthorized: Invalid token format");
    }
    let decoded;
    try {
      decoded = jwt2.verify(token, config_default.jwt_secret);
    } catch {
      throw new AppError(401, "Unauthorized: Invalid or expired token");
    }
    if (!decoded?.id || !decoded?.role) {
      throw new AppError(401, "Unauthorized: Invalid token payload");
    }
    req.user = {
      id: decoded.id,
      role: decoded.role
    };
    if (allowedRoles.length > 0 && !allowedRoles.includes(req.user.role)) {
      throw new AppError(
        403,
        "Forbidden: You do not have permission to perform this action"
      );
    }
    ;
    next();
  };
};

// src/constants/role.ts
var USER_ROLE = {
  attendee: "attendee",
  organizer: "organizer"
};

// src/modules/event/event.validation.ts
import { z as z2 } from "zod";
var createEventValidationSchema = z2.object({
  title: z2.string("Title is required").trim().min(3, "Title must be at least 3 characters long").max(255, "Title cannot exceed 255 characters"),
  description: z2.string("Description is required").trim().min(10, "Description must be at least 10 characters long"),
  category: z2.string("Category is required").trim().min(2, "Category is required"),
  date: z2.string("Event date is required").refine((val) => !isNaN(Date.parse(val)), {
    message: "Invalid date format (use ISO 8601 format, e.g., 2026-12-25T18:00:00Z)"
  }),
  location: z2.string("Location is required").trim().min(2, "Location is required"),
  total_seats: z2.number("Total seats must be a number").int("Total seats must be an integer").positive("Total seats must be greater than 0"),
  price: z2.number("Price must be a number").nonnegative("Price cannot be negative")
});
var eventIdParamsSchema = z2.object({
  id: z2.string().trim().regex(/^\d+$/, "Invalid event ID").transform((val) => Number(val)).refine((num) => Number.isSafeInteger(num) && num > 0, {
    message: "Invalid event ID"
  })
});
var updateEventValidationSchema = createEventValidationSchema.partial().refine(
  (data) => Object.values(data).some((v) => v !== void 0),
  { message: "At least one field is required to update" }
);
var EventValidations = {
  createEventValidationSchema,
  eventIdParamsSchema,
  updateEventValidationSchema
};

// src/modules/event/event.routes.ts
var router2 = Router2();
router2.post(
  "/",
  auth(USER_ROLE.organizer),
  validateRequest(EventValidations.createEventValidationSchema),
  eventController.createEvents
);
router2.get(
  "/",
  eventController.getAllEvents
);
router2.get("/:id", validateRequest(EventValidations.eventIdParamsSchema, "params"), eventController.getSingleEvent);
router2.patch(
  "/:id",
  auth(USER_ROLE.organizer),
  validateRequest(EventValidations.eventIdParamsSchema, "params"),
  validateRequest(EventValidations.updateEventValidationSchema, "body"),
  eventController.updateEvent
);
router2.delete(
  "/:id",
  auth(USER_ROLE.organizer),
  validateRequest(EventValidations.eventIdParamsSchema, "params"),
  eventController.deleteEvent
);
var eventRoute = router2;

// src/modules/bookings/booking.route.ts
import { Router as Router3 } from "express";

// src/modules/bookings/booking.service.ts
var bookEventIntoDB = async (payload, attendeeId) => {
  const { event_id, tickets_booked } = payload;
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const eventResult = await client.query(
      `SELECT * FROM events 
      WHERE id = $1 FOR UPDATE`,
      [event_id]
    );
    if (eventResult.rowCount === 0) {
      throw new AppError(404, "Event not found");
    }
    const event = eventResult.rows[0];
    if (event?.organizer_id === attendeeId) {
      throw new AppError(403, "Organizers cannot book tickets for their own events");
    }
    if (new Date(event.date) < /* @__PURE__ */ new Date()) {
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
var getUserBookingsFromDB = async (attendeeId) => {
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
var cancelBookingIntoDB = async (bookingId, attendeeId) => {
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
    if (new Date(booking.event_date) < /* @__PURE__ */ new Date()) {
      throw new AppError(
        400,
        "Cannot cancel booking for an event that has already passed"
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
      [booking.tickets_booked, booking.event_id]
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
var bookingService = {
  bookEventIntoDB,
  getUserBookingsFromDB,
  cancelBookingIntoDB
};

// src/modules/bookings/booking.controller.ts
var bookEvent = async (req, res, next) => {
  try {
    const attendeeId = Number(req.user.id);
    const booking = await bookingService.bookEventIntoDB(req.body, attendeeId);
    sendResponse_default(res, {
      statusCode: 201,
      success: true,
      message: "Tickets booked successfully",
      data: booking
    });
  } catch (er) {
    next(er);
  }
};
var getUserBookings = async (req, res, next) => {
  try {
    const attendeeId = Number(req.user.id);
    const bookings = await bookingService.getUserBookingsFromDB(attendeeId);
    sendResponse_default(res, {
      statusCode: 200,
      success: true,
      message: "Bookings retrieved successfully",
      data: bookings
    });
  } catch (er) {
    next(er);
  }
};
var cancelBooking = async (req, res, next) => {
  try {
    const bookingId = Number(req.params.id);
    const attendeeId = Number(req.user.id);
    const booking = await bookingService.cancelBookingIntoDB(bookingId, attendeeId);
    sendResponse_default(res, {
      statusCode: 200,
      success: true,
      message: "Booking cancelled successfully",
      data: booking
    });
  } catch (er) {
    next(er);
  }
};
var bookingController = {
  bookEvent,
  getUserBookings,
  cancelBooking
};

// src/modules/bookings/booking.validation.ts
import { z as z3 } from "zod";
var createBookingValidationSchema = z3.object({
  event_id: z3.number({
    error: (issue) => issue.input === void 0 ? "Event ID is required" : "Event ID must be a number"
  }).int("Event ID must be an integer").positive("Event ID must be a positive integer"),
  tickets_booked: z3.number({
    error: (issue) => issue.input === void 0 ? "Tickets booked is required" : "Tickets booked must be a number"
  }).int("Tickets booked must be an integer").min(1, "Must be at least 1")
});
var bookingIdParamsSchema = z3.object({
  id: z3.string().trim().regex(/^\d+$/, "Invalid booking ID").transform((val) => Number(val)).refine((num) => Number.isSafeInteger(num) && num > 0, {
    message: "Invalid booking ID"
  })
});
var BookingValidations = {
  createBookingValidationSchema,
  bookingIdParamsSchema
};

// src/modules/bookings/booking.route.ts
var router3 = Router3();
router3.post(
  "/",
  auth(USER_ROLE.attendee, USER_ROLE.organizer),
  validateRequest(BookingValidations.createBookingValidationSchema),
  bookingController.bookEvent
);
router3.get(
  "/",
  auth(USER_ROLE.attendee, USER_ROLE.organizer),
  bookingController.getUserBookings
);
router3.patch(
  "/:id/cancel",
  auth(USER_ROLE.attendee, USER_ROLE.organizer),
  validateRequest(BookingValidations.bookingIdParamsSchema, "params"),
  bookingController.cancelBooking
);
var bookingRoute = router3;

// src/app.ts
var app = express();
var corsOptions = {
  origin: "http://localhost:3000",
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  credentials: true
};
app.use(cors(corsOptions));
app.use(express.json());
app.use(express.text());
app.use(express.urlencoded());
initDB().catch(() => {
});
app.use("/api/v1/auth", authRoute);
app.use("/api/v1/events", eventRoute);
app.use("/api/v1/bookings", bookingRoute);
app.get("/", (req, res) => {
  res.send("EventHive Server is Running...");
});
app.use(globalErrorHandler);
var app_default = app;

// src/index.ts
var index_default = app_default;
export {
  index_default as default
};
//! Feature routes 
