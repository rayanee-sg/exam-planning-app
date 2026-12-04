import { describe, expect, it, vi } from "vitest";
import { createCrudService } from "../src/services/createCrudService.js";

describe("createCrudService", () => {
  it("maps service operations to the model, including composite keys", async () => {
    const model = {
      primaryKey: ["role_id", "permission_id"],
      findAll: vi.fn().mockResolvedValue([{ role_id: 2, permission_id: 7 }]),
      findByPrimaryKey: vi.fn().mockResolvedValue({ role_id: 2, permission_id: 7 }),
      create: vi.fn().mockResolvedValue({ insertId: 12, affectedRows: 1 }),
      updateByPrimaryKey: vi.fn().mockResolvedValue({ affectedRows: 1 }),
      deleteByPrimaryKey: vi.fn().mockResolvedValue({ affectedRows: 1 }),
    };
    const service = createCrudService(model);
    const key = { role_id: 2, permission_id: 7 };
    const data = { role_id: 2, permission_id: 7 };
    const pagination = { limit: 25, offset: 10 };

    await expect(service.list(pagination)).resolves.toEqual([
      { role_id: 2, permission_id: 7 },
    ]);
    await expect(service.getById(key)).resolves.toEqual({
      role_id: 2,
      permission_id: 7,
    });
    await expect(service.create(data)).resolves.toEqual({
      insertId: 12,
      affectedRows: 1,
    });
    await expect(service.update(key, data)).resolves.toEqual({
      affectedRows: 1,
    });
    await expect(service.remove(key)).resolves.toEqual({
      affectedRows: 1,
    });

    expect(service.primaryKey).toEqual(["role_id", "permission_id"]);
    expect(model.findAll).toHaveBeenCalledWith(pagination);
    expect(model.findByPrimaryKey).toHaveBeenCalledWith(key);
    expect(model.create).toHaveBeenCalledWith(data);
    expect(model.updateByPrimaryKey).toHaveBeenCalledWith(key, data);
    expect(model.deleteByPrimaryKey).toHaveBeenCalledWith(key);
  });
});
