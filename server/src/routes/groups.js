import controller from "../controllers/groups.js";
import service from "../services/groups.js";
import { createCrudRouter } from "./createCrudRouter.js";

export default createCrudRouter("groups", controller, service.primaryKey);
