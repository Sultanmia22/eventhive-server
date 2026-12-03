/// <reference path="./middleware/index.d.ts" />
import express, { type Express, type Request, type Response } from 'express';
import cors from "cors"
import { initDB } from './db';
import { globalErrorHandler } from './middleware/globalErrorHandler';
import { authRoute } from './modules/auth/auth.routes';
import { eventRoute } from './modules/event/event.routes';
import { bookingRoute } from './modules/bookings/booking.route';
const app: Express = express();

// Middleware
const corsOptions = {
  origin: 'http://localhost:3000', 
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],       
  credentials: true              
};

app.use(cors(corsOptions))
app.use(express.json())
app.use(express.text())
app.use(express.urlencoded())


// Data base Function here - lazy init for serverless
initDB().catch(() => {});


//! Feature routes 
// auth routes
app.use('/api/v1/auth',authRoute)

// event routes
app.use('/api/v1/events',eventRoute)


// booking routes 

app.use('/api/v1/bookings', bookingRoute);


// Root API end point
app.get('/', (req: Request, res: Response) => {
  res.send('EventHive Server is Running...');
});

// Global error 
app.use(globalErrorHandler)

export default app