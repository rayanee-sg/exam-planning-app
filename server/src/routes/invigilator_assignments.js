import controller from "../controllers/invigilator_assignments.js";
import service from "../services/invigilator_assignments.js";
import { createCrudRouter } from "./createCrudRouter.js";

export default createCrudRouter("invigilator_assignments", controller, service.primaryKey);
