import controller from "../controllers/invigilator_convocations.js";
import service from "../services/invigilator_convocations.js";
import { createCrudRouter } from "./createCrudRouter.js";

export default createCrudRouter("invigilator_convocations", controller, service.primaryKey);
