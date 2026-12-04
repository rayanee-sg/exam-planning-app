import { Router } from "express";
import { databasePool } from "../config/database.js";

export const healthRouter = Router();

healthRouter.get("/", async (_request, response) => {
  try {
    await databasePool.query("SELECT 1");
    response.status(200).json({ status: "ok", database: "up" });
  } catch {
    response.status(503).json({ status: "error", database: "down" });
  }
});