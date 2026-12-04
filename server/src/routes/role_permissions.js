import controller from "../controllers/role_permissions.js";
import service from "../services/role_permissions.js";
import { createCrudRouter } from "./createCrudRouter.js";

export default createCrudRouter("role_permissions", controller, service.primaryKey);
