import service from "../services/role_permissions.js";
import { createCrudController } from "./createCrudController.js";

const controller = createCrudController(service);

export const { getAll, getById, create, update, remove } = controller;
export default controller;
