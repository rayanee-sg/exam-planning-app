import controller from "../controllers/teachers.js";
import service from "../services/teachers.js";
import { createCrudRouter } from "./createCrudRouter.js";

export default createCrudRouter("teachers", controller, service.primaryKey);
