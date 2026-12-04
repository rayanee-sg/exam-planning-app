import controller from "../controllers/generated_document_rooms.js";
import service from "../services/generated_document_rooms.js";
import { createCrudRouter } from "./createCrudRouter.js";

export default createCrudRouter("generated_document_rooms", controller, service.primaryKey);
