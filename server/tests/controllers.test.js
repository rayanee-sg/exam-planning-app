import { describe, expect, it, vi } from "vitest";
import { createCrudController } from "../src/controllers/createCrudController.js";

function createResponse() {
  return {
    status: vi.fn(function status() {
      return this;
    }),
    json: vi.fn(function json() {
      return this;
    }),
    end: vi.fn(),
  };
}

describe("createCrudController", () => {
  it("paginates list requests and serializes records", async () => {
    const records = [{ id: 1, password_hash: "secret", first_name: "Amina" }];
    const service = {
      primaryKey: ["id"],
      list: vi.fn().mockResolvedValue(records),
    };
    const controller = createCrudController(service, {
      serialize: ({ password_hash: _passwordHash, ...user }) => user,
    });
    const response = createResponse();

    await controller.getAll(
      { query: { limit: "25", offset: "10" } },
      response,
      vi.fn(),
    );

    expect(service.list).toHaveBeenCalledWith({ limit: 25, offset: 10 });
    expect(response.json).toHaveBeenCalledWith([
      { id: 1, first_name: "Amina" },
    ]);
  });

  it("resolves composite keys and returns 404 for missing records", async () => {
    const service = {
      primaryKey: ["role_id", "permission_id"],
      getById: vi.fn().mockResolvedValue(null),
    };
    const controller = createCrudController(service);
    const response = createResponse();
    const next = vi.fn();

    await controller.getById(
      { params: { role_id: "2", permission_id: "7" } },
      response,
      next,
    );

    expect(service.getById).toHaveBeenCalledWith({
      role_id: "2",
      permission_id: "7",
    });
    expect(next).toHaveBeenCalledWith(
      expect.objectContaining({ status: 404, message: "Record not found" }),
    );
  });

  it("validates pagination and creates records with a 201 response", async () => {
    const service = {
      primaryKey: ["id"],
      list: vi.fn(),
      create: vi.fn().mockResolvedValue({ insertId: 12, affectedRows: 1 }),
    };
    const controller = createCrudController(service);
    const invalidRequestResponse = createResponse();
    const invalidNext = vi.fn();

    await controller.getAll(
      { query: { limit: "101" } },
      invalidRequestResponse,
      invalidNext,
    );
    expect(invalidNext).toHaveBeenCalledWith(
      expect.objectContaining({ status: 400 }),
    );
    expect(service.list).not.toHaveBeenCalled();

    const response = createResponse();
    await controller.create({ body: { name: "Group A" } }, response, vi.fn());

    expect(service.create).toHaveBeenCalledWith({ name: "Group A" });
    expect(response.status).toHaveBeenCalledWith(201);
    expect(response.json).toHaveBeenCalledWith({
      message: "Record created",
      id: 12,
    });
  });
});
