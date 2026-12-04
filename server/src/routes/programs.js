import controller from "../controllers/programs.js";
import service from "../services/programs.js";
import { createCrudRouter } from "./createCrudRouter.js";

export default createCrudRouter("programs", controller, service.primaryKey);
