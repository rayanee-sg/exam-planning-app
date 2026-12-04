import controller from "../controllers/roles.js";
import service from "../services/roles.js";
import { createCrudRouter } from "./createCrudRouter.js";

export default createCrudRouter("roles", controller, service.primaryKey);
