import { Router } from "express";
import { authenticate } from "../middleware/authenticate.js";
import { requirePermission } from "../middleware/authorize.js";

export function createCrudRouter(resource, controller, primaryKey) {
  const router = Router();
  const recordPath =
    primaryKey.length === 1
      ? "/:id"
      : `/${primaryKey.map((column) => `:${column}`).join("/")}`;

  router.use(authenticate);
  router.get("/", requirePermission(`${resource}.read`), controller.getAll);
  router.get(recordPath, requirePermission(`${resource}.read`), controller.getById);
  router.post("/", requirePermission(`${resource}.create`), controller.create);
  router.patch(
    recordPath,
    requirePermission(`${resource}.update`),
    controller.update,
  );
  router.delete(
    recordPath,
    requirePermission(`${resource}.delete`),
    controller.remove,
  );

  return router;
}
