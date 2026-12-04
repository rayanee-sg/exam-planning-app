import controller from "../controllers/user_roles.js";
import service from "../services/user_roles.js";
import { createCrudRouter } from "./createCrudRouter.js";

export default createCrudRouter("user_roles", controller, service.primaryKey);
