import { databasePool } from "../config/database.js";

export async function userHasPermission(userId, permissionName) {
  const [rows] = await databasePool.execute(
    `SELECT 1
     FROM user_roles AS user_role
     INNER JOIN role_permissions AS role_permission
       ON role_permission.role_id = user_role.role_id
     INNER JOIN permissions AS permission
       ON permission.id = role_permission.permission_id
     WHERE user_role.user_id = ?
       AND user_role.department_id IS NULL
       AND permission.name = ?
     LIMIT 1`,
    [userId, permissionName],
  );
  return rows.length > 0;
}
