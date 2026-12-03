# 🎉 EventHive – Event & Ticket Booking Platform

A scalable, modular backend platform for managing community events, ticket reservations with seat-count inventory, and role-based event organization.

## 📌 Live Deployment

- **API URL:** https://eventhive-api.onrender.com
- **GitHub Repo:** https://github.com/yourusername/eventhive-api

## 🎤 Interview Video

https://drive.google.com/your-video-link (or https://youtu.be/your-video-link)

## 🛠️ Tech Stack

- Node.js (LTS 22.x/24.x) + TypeScript (strict mode)
- Express 5.x (feature-based layered architecture: route → controller → service)
- PostgreSQL with native `pg` (Pool) — raw parameterized queries, no ORM
- JWT (jsonwebtoken) + bcryptjs for auth
- Zod for request validation
- Centralized error handling with custom `AppError`

## 👥 User Roles

| Role | Allowed Actions |
|------|-----------------|
| attendee | Register/login, browse & search events, book tickets, view own bookings, cancel own bookings |
| organizer | All attendee actions (except booking own events) + create/update/delete own events |

## ⚙️ Setup Instructions

1. **Clone the repo**
   ```bash
   git clone https://github.com/yourusername/eventhive-api.git
   cd eventhive-api
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Configure environment**
   ```bash
   cp .env.example .env
   # Fill in your DATABASE_URL, JWT_SECRET, etc.
   ```

4. **Run the server**
   ```bash
   npm run dev
   ```
   Server runs at `http://localhost:5000` (or PORT from .env)

## 🔐 Environment Variables (.env.example)

```env
DATABASE_URL=postgresql://user:password@host:5432/eventhive
JWT_SECRET=your-super-secret-jwt-key
JWT_EXPIRES_IN=7d
PORT=5000
```

## 📂 Project Structure

```
src/
├── app.ts
├── server.ts
├── config/
│   └── index.ts
├── db/
│   └── index.ts
├── middleware/
│   ├── auth.middleware.ts
│   ├── globalErrorHandler.ts
│   ├── validateRequest.ts
│   └── index.d.ts
├── utils/
│   └── sendResponse.ts
├── errors/
│   └── AppError.ts
├── constants/
│   └── role.ts
└── modules/
    ├── auth/
    │   ├── auth.routes.ts
    │   ├── auth.controller.ts
    │   ├── auth.service.ts
    │   ├── auth.validation.ts
    │   └── auth.interface.ts
    ├── event/
    │   ├── event.routes.ts
    │   ├── event.controller.ts
    │   ├── event.service.ts
    │   ├── event.validation.ts
    │   └── event.interface.ts
    └── bookings/
        ├── booking.route.ts
        ├── booking.controller.ts
        ├── booking.service.ts
        ├── booking.validation.ts
        └── booking.interface.ts
```

## 🌐 API Endpoints

### 🔹 Authentication

#### 1. User Registration — `POST /api/v1/auth/signup`
**Access:** Public. `role` optional (default: `attendee`; only `attendee` or `organizer`).

Request body:
```json
{
  "name": "Sarah Connor",
  "email": "sarah@eventhive.com",
  "password": "securePassword123",
  "role": "organizer"
}
```

Success response `201 Created`:
```json
{
  "success": true,
  "message": "User registered successfully",
  "data": {
    "id": 1,
    "name": "Sarah Connor",
    "email": "sarah@eventhive.com",
    "role": "organizer",
    "created_at": "2026-11-15T09:00:00.000Z",
    "updated_at": "2026-11-15T09:00:00.000Z"
  }
}
```
**Errors:** `400` validation failure · `409` email already registered

#### 2. User Login — `POST /api/v1/auth/login`
**Access:** Public.

Request body:
```json
{
  "email": "sarah@eventhive.com",
  "password": "securePassword123"
}
```

Success response `200 OK`:
```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": {
      "id": 1,
      "name": "Sarah Connor",
      "email": "sarah@eventhive.com",
      "role": "organizer"
    }
  }
}
```
**Errors:** `400` validation failure · `401` invalid email or password

### 🔹 Events

#### 3. Create Event — `POST /api/v1/events`
**Access:** Protected (organizer role only).
**Headers:** `Authorization: Bearer <JWT_TOKEN>` (or `Authorization: <JWT_TOKEN>`)

Request body:
```json
{
  "title": "TypeScript Advanced Architecture",
  "description": "Deep dive into enterprise TS patterns and modular design.",
  "category": "tech",
  "date": "2026-12-10T10:00:00.000Z",
  "location": "Dhaka Tech Hub",
  "total_seats": 50,
  "price": 1500.00
}
```

Success response `201 Created`:
```json
{
  "success": true,
  "message": "Event created successfully",
  "data": {
    "id": 1,
    "title": "TypeScript Advanced Architecture",
    "description": "Deep dive into enterprise TS patterns and modular design.",
    "category": "tech",
    "date": "2026-12-10T10:00:00.000Z",
    "location": "Dhaka Tech Hub",
    "total_seats": 50,
    "available_seats": 50,
    "price": "1500.00",
    "organizer_id": 1,
    "created_at": "2026-11-15T10:30:00.000Z",
    "updated_at": "2026-11-15T10:30:00.000Z"
  }
}
```
**Errors:** `400` validation failure · `401` missing/invalid token · `403` caller is not an organizer

#### 4. Get All Events — `GET /api/v1/events`
**Access:** Public. Optional query param: `?search=TypeScript` (case-insensitive ILIKE partial match on `title` or `description`). When omitted, all events ordered by `created_at` descending (newest first).

Success response `200 OK`:
```json
{
  "success": true,
  "message": "Events retrieved successfully",
  "data": [ { "id": 1, "title": "...", "price": "1500.00", "organizer_id": 1, "...": "..." } ]
}
```
Empty result returns `200` with `"data": []`.

#### 5. Get Single Event by ID — `GET /api/v1/events/:id`
**Access:** Public.

Success response `200 OK`:
```json
{
  "success": true,
  "message": "Event retrieved successfully",
  "data": {
    "id": 1,
    "title": "TypeScript Advanced Architecture",
    "description": "...",
    "category": "tech",
    "date": "2026-12-10T10:00:00.000Z",
    "location": "Dhaka Tech Hub",
    "total_seats": 50,
    "available_seats": 50,
    "price": "1500.00",
    "organizer_id": 1,
    "organizer": { "id": 1, "name": "Sarah Connor", "email": "sarah@eventhive.com" },
    "created_at": "2026-11-15T10:30:00.000Z",
    "updated_at": "2026-11-15T10:30:00.000Z"
  }
}
```
**Errors:** `400` invalid id · `404` event not found

#### 6. Update Event — `PATCH /api/v1/events/:id`
**Access:** Protected (organizer role who created the event; any other user gets `403`).
**Headers:** `Authorization: Bearer <JWT_TOKEN>` (or `Authorization: <JWT_TOKEN>`)

Updatable fields: `title`, `description`, `category`, `date`, `location`, `total_seats`, `price` (at least one required).

**Business Rule (Seat Adjustment):** When `total_seats` is updated, `available_seats = new_total_seats − sold` (sum of confirmed `tickets_booked`). If negative → `400`.

Success response `200 OK`:
```json
{
  "success": true,
  "message": "Event updated successfully",
  "data": { "id": 1, "title": "TypeScript Masterclass", "total_seats": 60, "available_seats": 60, "...": "..." }
}
```
**Errors:** `400` validation failure / empty body / total_seats below tickets sold · `401` · `403` not the owner · `404` event not found

#### 7. Delete Event — `DELETE /api/v1/events/:id`
**Access:** Protected (organizer role who created the event).
**Headers:** `Authorization: Bearer <JWT_TOKEN>` (or `Authorization: <JWT_TOKEN>`)

**Business Rule:** If the event has any confirmed bookings → `400` (deletion prohibited). Otherwise delete; cancelled bookings cascade-delete.

Success response `200 OK`:
```json
{
  "success": true,
  "message": "Event deleted successfully",
  "data": null
}
```
**Errors:** `400` event has confirmed bookings · `401` · `403` not the owner · `404` event not found

### 🔹 Bookings

#### 8. Book Event Tickets — `POST /api/v1/bookings`
**Access:** Protected (attendee or organizer).
**Headers:** `Authorization: Bearer <JWT_TOKEN>` (or `Authorization: <JWT_TOKEN>`)

Request body:
```json
{
  "event_id": 1,
  "tickets_booked": 2
}
```

**Business Rules (in order):**
1. Event not found → `404`
2. Organizer booking own event → `403`
3. Event date already passed → `400`
4. `available_seats < tickets_booked` → `400` (insufficient seats)
5. `total_price = event.price × tickets_booked`; decrement `available_seats`; insert booking `confirmed`

Success response `201 Created`:
```json
{
  "success": true,
  "message": "Tickets booked successfully",
  "data": {
    "id": 1,
    "event_id": 1,
    "attendee_id": 2,
    "tickets_booked": 2,
    "total_price": "3000.00",
    "status": "confirmed",
    "created_at": "2026-11-15T11:15:00.000Z",
    "updated_at": "2026-11-15T11:15:00.000Z"
  }
}
```
**Errors:** `400` validation failure / insufficient seats / event already passed · `401` · `403` organizer booking own event · `404` event not found

#### 9. Get User Bookings — `GET /api/v1/bookings`
**Access:** Protected (any authenticated user; returns only bookings of `req.user.id`, newest first).
**Headers:** `Authorization: Bearer <JWT_TOKEN>` (or `Authorization: <JWT_TOKEN>`)

Success response `200 OK`:
```json
{
  "success": true,
  "message": "Bookings retrieved successfully",
  "data": [
    {
      "id": 1,
      "event": {
        "id": 1,
        "title": "TypeScript Masterclass",
        "date": "2026-12-10T10:00:00.000Z",
        "location": "Dhaka Tech Hub"
      },
      "tickets_booked": 2,
      "total_price": "3000.00",
      "status": "confirmed",
      "created_at": "2026-11-15T11:15:00.000Z"
    }
  ]
}
```
Empty list returns `200` with `"data": []`.

**Errors:** `401` missing/invalid token

#### 10. Cancel Booking — `PATCH /api/v1/bookings/:id/cancel`
**Access:** Protected (any authenticated user, attendee or organizer, who owns the booking).
**Headers:** `Authorization: Bearer <JWT_TOKEN>` (or `Authorization: <JWT_TOKEN>`)

**Business Rules (in order):**
1. Booking not found → `404`
2. `attendee_id` is not `req.user.id` → `403`
3. Status already `cancelled` → `409`
4. Event date already passed → `400`
5. Update status to `cancelled`; add `tickets_booked` back to event's `available_seats`

Success response `200 OK`:
```json
{
  "success": true,
  "message": "Booking cancelled successfully",
  "data": {
    "id": 1,
    "event_id": 1,
    "attendee_id": 2,
    "tickets_booked": 2,
    "total_price": "3000.00",
    "status": "cancelled",
    "created_at": "2026-11-15T11:15:00.000Z",
    "updated_at": "2026-11-15T12:00:00.000Z"
  }
}
```
**Errors:** `400` invalid id / event already passed · `401` · `403` booking belongs to another user · `404` booking not found · `409` already cancelled

## 🚨 Response Patterns & HTTP Status Codes

**Standard Success Response:**
```json
{
  "success": true,
  "message": "Operation description",
  "data": {}
}
```

**Standard Error Response:**
```json
{
  "success": false,
  "message": "Validation Error",
  "errors": [{ "field": "tickets_booked", "message": "Must be at least 1" }]
}
```

| Status | Meaning |
|--------|---------|
| `200` OK | Successful GET, PATCH, DELETE |
| `201` Created | Successful POST creating a resource |
| `400` Bad Request | Validation failure, invalid input, sold out, event passed, deletion blocked |
| `401` Unauthorized | Missing, expired, or invalid JWT |
| `403` Forbidden | Insufficient role, own-event booking, another user's resource |
| `404` Not Found | Event/booking/user does not exist |
| `409` Conflict | Duplicate email, already cancelled |
| `500` Server Error | Unexpected failure |

## 📄 License

MIT