import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../src/config/database.js", () => ({
  databasePool: { execute: vi.fn() },
}));

import { databasePool } from "../src/config/database.js";
import { userHasPermission } from "../src/services/authorization.js";

describe("userHasPermission", () => {
  beforeEach(() => {
    databasePool.execute.mockReset();
  });

  it("checks a global role grant using bound values", async () => {
    databasePool.execute.mockResolvedValue([[{ 1: 1 }]]);

    await expect(userHasPermission("12", "groups.read")).resolves.toBe(true);

    expect(databasePool.execute).toHaveBeenCalledWith(
      expect.stringContaining("user_role.department_id IS NULL"),
      ["12", "groups.read"],
    );
  });

  it("returns false when no grant exists", async () => {
    databasePool.execute.mockResolvedValue([[]]);

    await expect(userHasPermission("12", "groups.read")).resolves.toBe(false);
  });
});
