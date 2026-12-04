import users from "../services/users.js";
import { verifyAccessToken } from "../utils/accessToken.js";
import { createHttpError } from "../utils/httpError.js";

export async function authenticate(request, _response, next) {
  try {
    const authorization = request.get("authorization");
    const match =
      typeof authorization === "string" &&
      authorization.match(/^Bearer ([^\s]+)$/i);
    if (!match) {
      throw createHttpError(401, "Authentication required");
    }

    const claims = verifyAccessToken(match[1]);
    const user = await users.getById(claims.sub);
    if (!user || !user.is_active) {
      throw createHttpError(401, "Authentication required");
    }

    const safeUser = { ...user };
    delete safeUser.password_hash;
    request.auth = { user: safeUser, userId: String(user.id) };
    next();
  } catch (error) {
    next(error);
  }
}
