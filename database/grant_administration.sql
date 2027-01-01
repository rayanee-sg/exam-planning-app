-- Idempotently grant the 'administration' role:
--   1. every permission currently held by 'admin_systeme', except those on
--      accounts and access control (users, user_roles, roles, permissions,
--      role_permissions), which would allow privilege escalation;
--   2. to every user holding 'admin_systeme' globally (department_id NULL).
-- Run after the admin bootstrap; seed_api_permissions.sql is not required.
-- Re-run it if 'admin_systeme' later receives new permissions or users.
USE examination_planning;

INSERT IGNORE INTO roles (name, description) VALUES
  ('administration', 'Exam planning administration');

INSERT IGNORE INTO role_permissions (role_id, permission_id)
SELECT target_role.id, source_grant.permission_id
FROM role_permissions AS source_grant
INNER JOIN roles AS source_role
  ON source_role.id = source_grant.role_id
 AND source_role.name = 'admin_systeme'
INNER JOIN permissions AS granted_permission
  ON granted_permission.id = source_grant.permission_id
INNER JOIN roles AS target_role
  ON target_role.name = 'administration'
WHERE SUBSTRING_INDEX(granted_permission.name, '.', 1) NOT IN (
  'users',
  'user_roles',
  'role_permissions',
  'roles',
  'permissions'
);

-- scope_department_id is generated from department_id (NULL becomes 0), so
-- uq_user_roles_scope also prevents duplicate global assignments.
INSERT IGNORE INTO user_roles (user_id, role_id, department_id)
SELECT source_assignment.user_id, target_role.id, NULL
FROM user_roles AS source_assignment
INNER JOIN roles AS source_role
  ON source_role.id = source_assignment.role_id
 AND source_role.name = 'admin_systeme'
INNER JOIN roles AS target_role
  ON target_role.name = 'administration'
WHERE source_assignment.department_id IS NULL;
