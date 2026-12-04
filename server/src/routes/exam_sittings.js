import controller from "../controllers/exam_sittings.js";
import service from "../services/exam_sittings.js";
import { createCrudRouter } from "./createCrudRouter.js";

export default createCrudRouter("exam_sittings", controller, service.primaryKey);
