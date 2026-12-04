import controller from "../controllers/students.js";
import service from "../services/students.js";
import { createCrudRouter } from "./createCrudRouter.js";

export default createCrudRouter("students", controller, service.primaryKey);
