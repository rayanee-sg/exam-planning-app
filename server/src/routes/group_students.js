import controller from "../controllers/group_students.js";
import service from "../services/group_students.js";
import { createCrudRouter } from "./createCrudRouter.js";

export default createCrudRouter("group_students", controller, service.primaryKey);
