import model from "../models/planning_conflicts.js";
import { createCrudService } from "./createCrudService.js";

const service = createCrudService(model);

export const { primaryKey, list, getById, create, update, remove } = service;
export default service;
