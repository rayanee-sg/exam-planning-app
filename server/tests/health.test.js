import express from "express";
import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../src/config/database.js", () => ({
  databasePool: { query: vi.fn() },
}));

import { databasePool } from "../src/config/database.js";
import { healthRouter } from "../src/routes/health.js";

const app = express();
app.use("/health", healthRouter);

describe("GET /health", () => {
  beforeEach(() => {
    databasePool.query.mockReset();
  });

  it("renvoie 200 quand MySQL répond", async () => {
    databasePool.query.mockResolvedValue([[{ 1: 1 }]]);
    const res = await request(app).get("/health");
    expect(res.statusCode).toBe(200);
    expect(res.body).toEqual({ status: "ok", database: "up" });
  });

  it("renvoie 503 quand MySQL est en panne", async () => {
    databasePool.query.mockRejectedValue(new Error("connexion refusée"));
    const res = await request(app).get("/health");
    expect(res.statusCode).toBe(503);
    expect(res.body).toEqual({ status: "error", database: "down" });
  });
});