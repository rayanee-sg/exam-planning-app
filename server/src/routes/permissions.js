import controller from "../controllers/permissions.js";
import service from "../services/permissions.js";
import { createCrudRouter } from "./createCrudRouter.js";

export default createCrudRouter("permissions", controller, service.primaryKey);
