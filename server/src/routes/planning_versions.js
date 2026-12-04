import controller from "../controllers/planning_versions.js";
import service from "../services/planning_versions.js";
import { createCrudRouter } from "./createCrudRouter.js";

export default createCrudRouter("planning_versions", controller, service.primaryKey);
