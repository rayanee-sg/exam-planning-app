import model from "../models/users.js";
import { createCrudController } from "./createCrudController.js";

const controller = createCrudController(model, {
  serialize: ({ password_hash: _passwordHash, ...user }) => user,
});

export const { getAll, getById, create, update, remove } = controller;
export default controller;
