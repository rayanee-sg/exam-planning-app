import controller from "../controllers/exam_sitting_students.js";
import service from "../services/exam_sitting_students.js";
import { createCrudRouter } from "./createCrudRouter.js";

export default createCrudRouter("exam_sitting_students", controller, service.primaryKey);
