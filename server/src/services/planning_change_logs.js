import model from "../models/planning_change_logs.js";
import { createCrudService } from "./createCrudService.js";

const service = createCrudService(model);

export const { primaryKey, list, getById, create, update, remove } = service;
export default service;
