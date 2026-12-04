import controller from "../controllers/planning_approvals.js";
import service from "../services/planning_approvals.js";
import { createCrudRouter } from "./createCrudRouter.js";

export default createCrudRouter("planning_approvals", controller, service.primaryKey);
