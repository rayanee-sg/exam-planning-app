import model from "../models/generated_document_rooms.js";
import { createCrudService } from "./createCrudService.js";

const service = createCrudService(model);

export const { primaryKey, list, getById, create, update, remove } = service;
export default service;
