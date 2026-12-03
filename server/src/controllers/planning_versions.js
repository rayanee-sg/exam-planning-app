import model from "../models/planning_versions.js";
import { createCrudController } from "./createCrudController.js";

const controller = createCrudController(model);

export const { getAll, getById, create, update, remove } = controller;
export default controller;
