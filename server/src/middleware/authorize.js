import { userHasPermission } from "../services/authorization.js";
import { createHttpError } from "../utils/httpError.js";

export function createPermissionAuthorizer(checkPermission = userHasPermission) {
  return function requirePermission(permissionName) {
    return async (request, _response, next) => {
      try {
        if (!request.auth?.userId) {
          throw createHttpError(401, "Authentication required");
        }

        if (!(await checkPermission(request.auth.userId, permissionName))) {
          throw createHttpError(403, "Permission denied");
        }

        next();
      } catch (error) {
        next(error);
      }
    };
  };
}

export const requirePermission = createPermissionAuthorizer();
