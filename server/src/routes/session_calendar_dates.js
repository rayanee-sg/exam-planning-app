import controller from "../controllers/session_calendar_dates.js";
import service from "../services/session_calendar_dates.js";
import { createCrudRouter } from "./createCrudRouter.js";

export default createCrudRouter("session_calendar_dates", controller, service.primaryKey);
