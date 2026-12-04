import controller from "../controllers/session_time_windows.js";
import service from "../services/session_time_windows.js";
import { createCrudRouter } from "./createCrudRouter.js";

export default createCrudRouter("session_time_windows", controller, service.primaryKey);
