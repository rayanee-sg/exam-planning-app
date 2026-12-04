import controller from "../controllers/attendance_records.js";
import service from "../services/attendance_records.js";
import { createCrudRouter } from "./createCrudRouter.js";

export default createCrudRouter("attendance_records", controller, service.primaryKey);
