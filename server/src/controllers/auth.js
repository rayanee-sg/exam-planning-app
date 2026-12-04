import { login, getPublicUser } from "../services/auth.js";
import { createHttpError } from "../utils/httpError.js";

export async function createSession(request, response, next) {
  try {
    if (
      !request.body ||
      typeof request.body !== "object" ||
      Array.isArray(request.body)
    ) {
      throw createHttpError(400, "Request body must be a JSON object");
    }

    response.json(await login(request.body));
  } catch (error) {
    next(error);
  }
}

export function getSession(request, response, next) {
  if (!request.auth?.user) {
    return next(createHttpError(401, "Authentication required"));
  }

  response.json(getPublicUser(request.auth.user));
}
