import { describe, expect, it, vi } from "vitest";

vi.mock("../src/config/database.js", () => ({
  databasePool: { execute: vi.fn() },
}));

import { createModel } from "../src/models/baseModel.js";

describe("createModel", () => {
  it("uses bound values for composite primary-key lookups", async () => {
    const rows = [{ role_id: 2, permission_id: 7 }];
    const pool = { execute: vi.fn().mockResolvedValue([rows]) };
    const model = createModel("role_permissions", ["role_id", "permission_id"], {
      pool,
    });

    await expect(
      model.findByPrimaryKey({ role_id: 2, permission_id: 7 }),
    ).resolves.toBe(rows[0]);
    expect(pool.execute).toHaveBeenCalledWith(
      "SELECT * FROM `role_permissions` WHERE `role_id` = ? AND `permission_id` = ? LIMIT 1",
      [2, 7],
    );
  });

  it("inserts only supplied, non-generated columns", async () => {
    const pool = {
      execute: vi.fn().mockResolvedValue([{ insertId: 12, affectedRows: 1 }]),
    };
    const model = createModel("user_roles", ["id"], {
      pool,
      generatedColumns: ["scope_department_id"],
    });

    await expect(
      model.create({ user_id: 3, role_id: 1, department_id: null }),
    ).resolves.toEqual({ insertId: 12, affectedRows: 1 });
    expect(pool.execute).toHaveBeenCalledWith(
      "INSERT INTO `user_roles` (`user_id`, `role_id`, `department_id`) VALUES (?, ?, ?)",
      [3, 1, null],
    );
    await expect(
      model.create({ user_id: 3, scope_department_id: 0 }),
    ).rejects.toThrow("Cannot write generated column");
  });

  it("rejects unsafe or incomplete mutations", async () => {
    const pool = {
      execute: vi.fn().mockResolvedValue([{ affectedRows: 1 }]),
    };
    const model = createModel("groups", ["id"], { pool });

    await expect(model.updateByPrimaryKey(undefined, { name: "Group A" })).rejects.toThrow(
      "undefined values",
    );
    await expect(model.deleteByPrimaryKey(4)).resolves.toEqual({ affectedRows: 1 });
    expect(pool.execute).toHaveBeenCalledWith(
      "DELETE FROM `groups` WHERE `id` = ?",
      [4],
    );
  });

  it("rejects unsafe SQL identifiers", () => {
    expect(() => createModel("users; DROP TABLE users", ["id"])).toThrow(
      "Invalid SQL identifier",
    );
  });
});
