import { describe, expect, it, vi } from "vitest";
import { bootstrapAdministrator } from "../src/services/adminBootstrap.js";

function createDatabase({ existingAdmin = null } = {}) {
  const state = {
    existingAdmin,
    user: null,
    grants: [],
    permissionNames: [],
  };
  const connection = {
    beginTransaction: vi.fn().mockResolvedValue(undefined),
    commit: vi.fn().mockResolvedValue(undefined),
    rollback: vi.fn().mockResolvedValue(undefined),
    release: vi.fn(),
    execute: vi.fn(async (sql, values = []) => {
      if (sql.startsWith("INSERT IGNORE INTO roles")) {
        return [{ affectedRows: 1 }];
      }
      if (sql.startsWith("SELECT id FROM roles")) {
        return [[{ id: 5 }]];
      }
      if (sql.includes("FROM users") && sql.includes("INNER JOIN user_roles")) {
        return [state.existingAdmin ? [state.existingAdmin] : []];
      }
      if (sql.startsWith("SELECT id FROM users WHERE email")) {
        return [state.user ? [{ id: state.user.id }] : []];
      }
      if (sql.startsWith("INSERT IGNORE INTO permissions")) {
        state.permissionNames = values.filter(
          (_value, index) => index % 2 === 0,
        );
        return [{ affectedRows: state.permissionNames.length }];
      }
      if (sql.startsWith("SELECT id, name FROM permissions")) {
        return [
          values.map((name, index) => ({ id: index + 10, name })),
        ];
      }
      if (sql.startsWith("INSERT INTO users")) {
        state.user = {
          id: 31,
          first_name: values[0],
          last_name: values[1],
          email: values[2],
          password_hash: values[3],
        };
        return [{ insertId: state.user.id }];
      }
      if (sql.startsWith("INSERT INTO user_roles")) {
        state.existingAdmin = { id: state.user.id, email: state.user.email };
        return [{ insertId: 1 }];
      }
      if (sql.startsWith("INSERT IGNORE INTO role_permissions")) {
        state.grants = values;
        return [{ affectedRows: values.length / 2 }];
      }

      throw new Error(`Unexpected SQL in test: ${sql}`);
    }),
  };
  return {
    state,
    connection,
    pool: { getConnection: vi.fn().mockResolvedValue(connection) },
  };
}

const credentials = {
  email: "Admin@university.example",
  firstName: "System",
  lastName: "Administrator",
  password: "a-strong-initial-password",
};

describe("bootstrapAdministrator", () => {
  it("creates the account, global role, and only CRUD permissions transactionally", async () => {
    const database = createDatabase();
    const hash = vi.fn().mockResolvedValue("scrypt$hashed");

    await expect(
      bootstrapAdministrator({
        pool: database.pool,
        credentials,
        hash,
        resources: async () => ["groups"],
      }),
    ).resolves.toEqual({ created: true, userId: 31 });

    expect(database.state.user).toMatchObject({
      email: "admin@university.example",
      password_hash: "scrypt$hashed",
    });
    expect(database.state.permissionNames).toEqual([
      "groups.read",
      "groups.create",
      "groups.update",
      "groups.delete",
    ]);
    expect(database.state.grants).toEqual([5, 10, 5, 11, 5, 12, 5, 13]);
    expect(hash).toHaveBeenCalledWith(credentials.password);
    expect(database.connection.commit).toHaveBeenCalledOnce();
    expect(database.connection.release).toHaveBeenCalledOnce();
  });

  it("is idempotent and does not hash or replace an existing administrator", async () => {
    const database = createDatabase({
      existingAdmin: { id: 31, email: "admin@university.example" },
    });
    const hash = vi.fn();

    await expect(
      bootstrapAdministrator({
        pool: database.pool,
        credentials,
        hash,
        resources: async () => ["groups"],
      }),
    ).resolves.toEqual({ created: false, userId: 31 });

    expect(hash).not.toHaveBeenCalled();
    expect(database.connection.commit).toHaveBeenCalledOnce();
    expect(database.connection.rollback).not.toHaveBeenCalled();
  });

  it("refuses to overwrite a different existing administrator", async () => {
    const database = createDatabase({
      existingAdmin: { id: 8, email: "other@university.example" },
    });

    await expect(
      bootstrapAdministrator({
        pool: database.pool,
        credentials,
        resources: async () => ["groups"],
      }),
    ).rejects.toThrow("A system administrator already exists");

    expect(database.connection.rollback).toHaveBeenCalledOnce();
    expect(database.state.user).toBeNull();
  });
});
