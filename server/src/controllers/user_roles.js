import model from "../models/user_roles.js";
import { createCrudController } from "./createCrudController.js";

const controller = createCrudController(model);

export const { getAll, getById, create, update, remove } = controller;
export default controller;
