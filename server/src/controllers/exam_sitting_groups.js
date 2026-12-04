import service from "../services/exam_sitting_groups.js";
import { createCrudController } from "./createCrudController.js";

const controller = createCrudController(service);

export const { getAll, getById, create, update, remove } = controller;
export default controller;
