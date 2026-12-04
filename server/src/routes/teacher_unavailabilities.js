import controller from "../controllers/teacher_unavailabilities.js";
import service from "../services/teacher_unavailabilities.js";
import { createCrudRouter } from "./createCrudRouter.js";

export default createCrudRouter("teacher_unavailabilities", controller, service.primaryKey);
