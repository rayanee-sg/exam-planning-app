import users from "./users.js";
import students from "./students.js";
import teachers from "./teachers.js";
import userRoles from "./user_roles.js";
import roles from "./roles.js";
import { createAccessToken } from "../utils/accessToken.js";
import { createHttpError } from "../utils/httpError.js";
import { verifyPassword } from "./passwords.js";

function serializeUser(user) {
  const safeUser = { ...user };
  delete safeUser.password_hash;
  return safeUser;
}

async function findUserByIdentifier(identifier) {
  const [emailMatch] = await users.list({
    where: { email: identifier },
    limit: 1,
  });
  if (emailMatch) {
    return emailMatch;
  }

  const [student] = await students.list({
    where: { student_number: identifier },
    limit: 1,
  });
  if (student) {
    return users.getById(student.user_id);
  }

  const [teacher] = await teachers.list({
    where: { employee_number: identifier },
    limit: 1,
  });
  return teacher ? users.getById(teacher.user_id) : null;
}

async function getRoleNames(userId) {
  const assignments = await userRoles.list({
    where: { user_id: userId },
    limit: 100,
  });
  const assignedRoles = await Promise.all(
    assignments.map(({ role_id }) => roles.getById(role_id)),
  );
  return assignedRoles.filter(Boolean).map(({ name }) => name);
}

export async function login(credentials = {}) {
  const identifier = credentials.identifiant ?? credentials.email;
  const password = credentials.motDePasse ?? credentials.password;
  if (typeof identifier !== "string" || typeof password !== "string") {
    throw createHttpError(400, "Identifier and password are required");
  }

  const normalizedIdentifier = identifier.trim();
  if (!normalizedIdentifier) {
    throw createHttpError(400, "Identifier and password are required");
  }

  const user = await findUserByIdentifier(normalizedIdentifier);

  if (
    !user ||
    !user.is_active ||
    !(await verifyPassword(password, user.password_hash))
  ) {
    throw createHttpError(401, "Invalid email or password");
  }

  return {
    token: createAccessToken(user.id),
    utilisateur: {
      id: user.id,
      nom: `${user.first_name} ${user.last_name}`,
      roles: await getRoleNames(user.id),
    },
  };
}

export function getPublicUser(user) {
  return serializeUser(user);
}
