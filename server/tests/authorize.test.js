import { describe, expect, it, vi } from "vitest";
import { createPermissionAuthorizer } from "../src/middleware/authorize.js";

describe("permission authorization", () => {
  it("allows a matching permission assigned to a global role", async () => {
    const checkPermission = vi.fn().mockResolvedValue(true);
    const middleware =
      createPermissionAuthorizer(checkPermission)("groups.read");
    const next = vi.fn();

    await middleware({ auth: { userId: "2" } }, {}, next);

    expect(checkPermission).toHaveBeenCalledWith("2", "groups.read");
    expect(next).toHaveBeenCalledOnce();
    expect(next).toHaveBeenCalledWith();
  });

  it("denies permission when there is no matching global grant", async () => {
    const checkPermission = vi.fn().mockResolvedValue(false);
    const middleware =
      createPermissionAuthorizer(checkPermission)("groups.read");
    const next = vi.fn();

    await middleware({ auth: { userId: "2" } }, {}, next);

    expect(checkPermission).toHaveBeenCalledWith("2", "groups.read");
    expect(next).toHaveBeenCalledWith(
      expect.objectContaining({ status: 403, message: "Permission denied" }),
    );
  });
});
