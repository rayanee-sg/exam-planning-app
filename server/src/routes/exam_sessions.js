import controller from "../controllers/exam_sessions.js";
import service from "../services/exam_sessions.js";
import { createCrudRouter } from "./createCrudRouter.js";

export default createCrudRouter("exam_sessions", controller, service.primaryKey);
