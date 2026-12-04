import controller from "../controllers/exams.js";
import service from "../services/exams.js";
import { createCrudRouter } from "./createCrudRouter.js";

export default createCrudRouter("exams", controller, service.primaryKey);
