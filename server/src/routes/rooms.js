import controller from "../controllers/rooms.js";
import service from "../services/rooms.js";
import { createCrudRouter } from "./createCrudRouter.js";

export default createCrudRouter("rooms", controller, service.primaryKey);
