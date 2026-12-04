import controller from "../controllers/academic_years.js";
import service from "../services/academic_years.js";
import { createCrudRouter } from "./createCrudRouter.js";

export default createCrudRouter("academic_years", controller, service.primaryKey);
