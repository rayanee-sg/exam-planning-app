import controller from "../controllers/invigilator_requirement_rules.js";
import service from "../services/invigilator_requirement_rules.js";
import { createCrudRouter } from "./createCrudRouter.js";

export default createCrudRouter("invigilator_requirement_rules", controller, service.primaryKey);
