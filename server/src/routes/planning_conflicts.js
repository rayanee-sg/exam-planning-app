import controller from "../controllers/planning_conflicts.js";
import service from "../services/planning_conflicts.js";
import { createCrudRouter } from "./createCrudRouter.js";

export default createCrudRouter("planning_conflicts", controller, service.primaryKey);
