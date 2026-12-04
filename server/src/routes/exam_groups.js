import controller from "../controllers/exam_groups.js";
import service from "../services/exam_groups.js";
import { createCrudRouter } from "./createCrudRouter.js";

export default createCrudRouter("exam_groups", controller, service.primaryKey);
