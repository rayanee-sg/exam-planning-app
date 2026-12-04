import controller from "../controllers/session_working_days.js";
import service from "../services/session_working_days.js";
import { createCrudRouter } from "./createCrudRouter.js";

export default createCrudRouter("session_working_days", controller, service.primaryKey);
