import controller from "../controllers/sitting_rooms.js";
import service from "../services/sitting_rooms.js";
import { createCrudRouter } from "./createCrudRouter.js";

export default createCrudRouter("sitting_rooms", controller, service.primaryKey);
