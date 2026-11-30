import { Router } from "express";
import { eventController } from "./event.controller";
import { auth } from "../../middleware/auth.middleware";
import { USER_ROLE } from "../../constants/role";

const router = Router()

router.post("/",auth(USER_ROLE.organizer),eventController.createEvents)

export const eventRoute = router