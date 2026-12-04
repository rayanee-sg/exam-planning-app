import controller from "../controllers/generated_documents.js";
import service from "../services/generated_documents.js";
import { createCrudRouter } from "./createCrudRouter.js";

export default createCrudRouter("generated_documents", controller, service.primaryKey);
