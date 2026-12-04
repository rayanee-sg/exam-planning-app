import { describe, expect, it, vi } from "vitest";
import { errorHandler } from "../src/middleware/errorHandler.js";

function createResponse() {
  return {
    status: vi.fn(function status() {
      return this;
    }),
    json: vi.fn(),
  };
}

describe("errorHandler", () => {
  it("returns useful exposed client errors with the standard error field", () => {
    const response = createResponse();
    const error = Object.assign(new Error("Permission denied"), {
      status: 403,
      expose: true,
    });

    errorHandler(error, {}, response, vi.fn());

    expect(response.status).toHaveBeenCalledWith(403);
    expect(response.json).toHaveBeenCalledWith({ error: "Permission denied" });
  });

  it("does not expose internal or database error details", () => {
    const response = createResponse();
    const logError = vi.spyOn(console, "error").mockImplementation(() => {});
    const error = Object.assign(
      new Error("ER_ACCESS_DENIED_ERROR: database password rejected"),
      { code: "ER_ACCESS_DENIED_ERROR", status: 500, expose: true },
    );

    errorHandler(error, {}, response, vi.fn());

    expect(response.status).toHaveBeenCalledWith(500);
    expect(response.json).toHaveBeenCalledWith({
      error: "Internal server error",
    });
    expect(logError).toHaveBeenCalledWith(error);
    logError.mockRestore();
  });
});
