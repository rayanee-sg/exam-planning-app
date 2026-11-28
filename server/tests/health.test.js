import express from "express";
import request from "supertest";
import { describe, it, expect } from "vitest";
import { healthRouter } from "../src/routes/health.js";

const app = express();
app.use("/health", healthRouter);

describe("GET /health", () => {
  it("renvoie 200 et status ok", async () => {
    const res = await request(app).get("/health");
    expect(res.statusCode).toBe(200);
    expect(res.body.status).toBe("ok");
  });
});