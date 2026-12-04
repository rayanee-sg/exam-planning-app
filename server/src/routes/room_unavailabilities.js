import controller from "../controllers/room_unavailabilities.js";
import service from "../services/room_unavailabilities.js";
import { createCrudRouter } from "./createCrudRouter.js";

export default createCrudRouter("room_unavailabilities", controller, service.primaryKey);
