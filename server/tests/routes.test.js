import request from "supertest";
import { describe, expect, it, vi } from "vitest";

vi.mock("../src/config/database.js", () => ({
  databasePool: { query: vi.fn().mockResolvedValue([[{ 1: 1 }]]) },
}));

import app from "../src/app.js";

describe("API routes", () => {
  it("mounts the health endpoint", async () => {
    const response = await request(app).get("/health");

    expect(response.status).toBe(200);
    expect(response.body.status).toBe("ok");
  });

  it("requires authentication on resource routes", async () => {
    const response = await request(app).get("/api/groups");

    expect(response.status).toBe(401);
    expect(response.body.error).toBe("Authentication required");
  });

  it("keeps the session endpoint private", async () => {
    const response = await request(app).get("/api/auth/me");

    expect(response.status).toBe(401);
  });

  it("validates login input before querying user records", async () => {
    const response = await request(app).post("/api/auth/login").send({});

    expect(response.status).toBe(400);
    expect(response.body.error).toBe("Identifier and password are required");
  });
});
