import service from "../services/users.js";
import { createCrudController } from "./createCrudController.js";

const controller = createCrudController(service, {
  serialize: ({ password_hash: _passwordHash, ...user }) => user,
});

export const { getAll, getById, create, update, remove } = controller;
export default controller;
