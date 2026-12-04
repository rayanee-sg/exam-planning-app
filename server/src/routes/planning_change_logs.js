import controller from "../controllers/planning_change_logs.js";
import service from "../services/planning_change_logs.js";
import { createCrudRouter } from "./createCrudRouter.js";

export default createCrudRouter("planning_change_logs", controller, service.primaryKey);
