import controller from "../controllers/planning_version_rules.js";
import service from "../services/planning_version_rules.js";
import { createCrudRouter } from "./createCrudRouter.js";

export default createCrudRouter("planning_version_rules", controller, service.primaryKey);
