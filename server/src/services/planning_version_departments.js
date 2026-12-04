import model from "../models/planning_version_departments.js";
import { createCrudService } from "./createCrudService.js";

const service = createCrudService(model);

export const { primaryKey, list, getById, create, update, remove } = service;
export default service;
