import controller from "../controllers/convocations.js";
import service from "../services/convocations.js";
import { createCrudRouter } from "./createCrudRouter.js";

export default createCrudRouter("convocations", controller, service.primaryKey);
