import model from "../models/session_working_days.js";
import { createCrudController } from "./createCrudController.js";

const controller = createCrudController(model);

export const { getAll, getById, create, update, remove } = controller;
export default controller;
