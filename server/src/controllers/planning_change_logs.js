import service from "../services/planning_change_logs.js";
import { createCrudController } from "./createCrudController.js";

const controller = createCrudController(service);

export const { getAll, getById, create, update, remove } = controller;
export default controller;
