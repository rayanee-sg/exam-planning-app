import controller from "../controllers/departments.js";
import service from "../services/departments.js";
import { createCrudRouter } from "./createCrudRouter.js";

export default createCrudRouter("departments", controller, service.primaryKey);
