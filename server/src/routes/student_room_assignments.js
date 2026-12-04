import controller from "../controllers/student_room_assignments.js";
import service from "../services/student_room_assignments.js";
import { createCrudRouter } from "./createCrudRouter.js";

export default createCrudRouter("student_room_assignments", controller, service.primaryKey);
