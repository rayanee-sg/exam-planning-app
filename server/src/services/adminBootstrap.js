import { readdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { databasePool } from "../config/database.js";
import { hashPassword } from "./passwords.js";

const ADMIN_ROLE = "admin_systeme";
const ACTIONS = ["read", "create", "update", "delete"];
const MODEL_DIRECTORY = fileURLToPath(new URL("../models/", import.meta.url));

function requiredText(value, name, maxLength) {
  if (
    typeof value !== "string" ||
    value.trim().length === 0 ||
    value.trim().length > maxLength
  ) {
    throw new Error(`${name} is required and must be at most ${maxLength} characters`);
  }
  return value.trim();
}

function validateCredentials(credentials) {
  const email = requiredText(credentials.email, "BOOTSTRAP_ADMIN_EMAIL", 255);
  const firstName = requiredText(
    credentials.firstName,
    "BOOTSTRAP_ADMIN_FIRST_NAME",
    100,
  );
  const lastName = requiredText(
    credentials.lastName,
    "BOOTSTRAP_ADMIN_LAST_NAME",
    100,
  );
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error("BOOTSTRAP_ADMIN_EMAIL must be a valid email address");
  }
  if (
    typeof credentials.password !== "string" ||
    credentials.password.length < 8 ||
    credentials.password.length > 128
  ) {
    throw new Error(
      "BOOTSTRAP_ADMIN_PASSWORD must be between 8 and 128 characters",
    );
  }

  return { email: email.toLowerCase(), firstName, lastName, password: credentials.password };
}

async function discoverResources() {
  const files = await readdir(MODEL_DIRECTORY);
  return files
    .filter((file) => file.endsWith(".js") && file !== "baseModel.js")
    .map((file) => file.slice(0, -3))
    .filter((name) => /^[a-z][a-z0-9_]*$/.test(name));
}

export async function bootstrapAdministrator({
  pool = databasePool,
  credentials,
  hash = hashPassword,
  resources = discoverResources,
} = {}) {
  const admin = validateCredentials(credentials ?? {});
  const resourceNames = await resources();
  if (resourceNames.length === 0) {
    throw new Error("No API resources were found for administrator permissions");
  }

  const connection = await pool.getConnection();
  let transactionStarted = false;
  try {
    await connection.beginTransaction();
    transactionStarted = true;

    await connection.execute(
      "INSERT IGNORE INTO roles (name, description) VALUES (?, ?)",
      [ADMIN_ROLE, "System administrator"],
    );
    const [roleRows] = await connection.execute(
      "SELECT id FROM roles WHERE name = ? FOR UPDATE",
      [ADMIN_ROLE],
    );
    const role = roleRows[0];
    if (!role) {
      throw new Error("Could not find or create the system administrator role");
    }

    const [administrators] = await connection.execute(
      `SELECT users.id, users.email
       FROM users
       INNER JOIN user_roles ON user_roles.user_id = users.id
       WHERE user_roles.role_id = ?
         AND user_roles.department_id IS NULL
       LIMIT 1
       FOR UPDATE`,
      [role.id],
    );
    if (administrators.length > 0) {
      if (administrators[0].email.toLowerCase() !== admin.email) {
        throw new Error(
          "A system administrator already exists; bootstrap will not replace or add another administrator",
        );
      }

      await connection.commit();
      return { created: false, userId: administrators[0].id };
    }

    const [existingUsers] = await connection.execute(
      "SELECT id FROM users WHERE email = ? LIMIT 1 FOR UPDATE",
      [admin.email],
    );
    if (existingUsers.length > 0) {
      throw new Error(
        "The bootstrap email already belongs to a non-administrator account; no changes were made",
      );
    }

    const permissionNames = resourceNames.flatMap((resource) =>
      ACTIONS.map((action) => `${resource}.${action}`),
    );
    const permissionValues = permissionNames.flatMap((name) => [
      name,
      `${name.slice(name.lastIndexOf(".") + 1)} permission for ${name.slice(0, name.lastIndexOf("."))}`,
    ]);
    const permissionPlaceholders = permissionNames
      .map(() => "(?, ?)")
      .join(", ");

    await connection.execute(
      `INSERT IGNORE INTO permissions (name, description) VALUES ${permissionPlaceholders}`,
      permissionValues,
    );
    const [permissions] = await connection.execute(
      `SELECT id, name FROM permissions WHERE name IN (${permissionNames.map(() => "?").join(", ")})`,
      permissionNames,
    );
    const permissionIdsByName = new Map(
      permissions.map(({ id, name }) => [name, id]),
    );
    if (permissionIdsByName.size !== permissionNames.length) {
      throw new Error("Could not provision all required administrator permissions");
    }

    const passwordHash = await hash(admin.password);
    const [userResult] = await connection.execute(
      `INSERT INTO users (first_name, last_name, email, password_hash)
       VALUES (?, ?, ?, ?)`,
      [admin.firstName, admin.lastName, admin.email, passwordHash],
    );
    await connection.execute(
      "INSERT INTO user_roles (user_id, role_id, department_id) VALUES (?, ?, NULL)",
      [userResult.insertId, role.id],
    );

    const grants = permissionNames.map((name) => [
      role.id,
      permissionIdsByName.get(name),
    ]);
    await connection.execute(
      `INSERT IGNORE INTO role_permissions (role_id, permission_id) VALUES ${grants.map(() => "(?, ?)").join(", ")}`,
      grants.flat(),
    );

    await connection.commit();
    return { created: true, userId: userResult.insertId };
  } catch (error) {
    if (transactionStarted) {
      await connection.rollback();
    }
    throw error;
  } finally {
    connection.release();
  }
}
