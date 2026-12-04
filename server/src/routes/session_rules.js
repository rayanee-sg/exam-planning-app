import controller from "../controllers/session_rules.js";
import service from "../services/session_rules.js";
import { createCrudRouter } from "./createCrudRouter.js";

export default createCrudRouter("session_rules", controller, service.primaryKey);
