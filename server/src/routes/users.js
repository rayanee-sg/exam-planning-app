import controller from "../controllers/users.js";
import service from "../services/users.js";
import { createCrudRouter } from "./createCrudRouter.js";

export default createCrudRouter("users", controller, service.primaryKey);
