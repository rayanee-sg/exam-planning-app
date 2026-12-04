import controller from "../controllers/modules.js";
import service from "../services/modules.js";
import { createCrudRouter } from "./createCrudRouter.js";

export default createCrudRouter("modules", controller, service.primaryKey);
