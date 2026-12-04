import model from "../models/users.js";
import { createCrudService } from "./createCrudService.js";
import { hashPassword } from "./passwords.js";
import { createHttpError } from "../utils/httpError.js";

const modelService = createCrudService(model);

function assertUserData(data) {
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    throw createHttpError(400, "User data must be an object");
  }
  if (Object.hasOwn(data, "password_hash")) {
    throw createHttpError(400, "password_hash cannot be set directly");
  }
}

const service = {
  ...modelService,

  async create(data) {
    assertUserData(data);
    const { password, ...user } = data;
    return modelService.create({
      ...user,
      password_hash: await hashPassword(password),
    });
  },

  async update(key, data) {
    assertUserData(data);
    const { password, ...user } = data;
    const changes = { ...user };
    if (password !== undefined) {
      changes.password_hash = await hashPassword(password);
    }
    return modelService.update(key, changes);
  },
};

export const { primaryKey, list, getById, create, update, remove } = service;
export default service;
