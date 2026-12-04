import controller from "../controllers/planning_generation_runs.js";
import service from "../services/planning_generation_runs.js";
import { createCrudRouter } from "./createCrudRouter.js";

export default createCrudRouter("planning_generation_runs", controller, service.primaryKey);
