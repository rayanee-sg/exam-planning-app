import controller from "../controllers/planning_version_departments.js";
import service from "../services/planning_version_departments.js";
import { createCrudRouter } from "./createCrudRouter.js";

export default createCrudRouter("planning_version_departments", controller, service.primaryKey);
