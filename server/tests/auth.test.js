import { afterEach, describe, expect, it, vi } from "vitest";
import {
  createAccessToken,
  validateJwtSecret,
  verifyAccessToken,
} from "../src/utils/accessToken.js";
import { hashPassword, verifyPassword } from "../src/services/passwords.js";

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("access tokens", () => {
  it("fails clearly when JWT_SECRET is missing or too short", () => {
    vi.stubEnv("JWT_SECRET", "");
    expect(() => validateJwtSecret()).toThrow(
      "JWT_SECRET is required and must contain at least 32 characters",
    );
    vi.stubEnv("JWT_SECRET", "short");
    expect(() => validateJwtSecret()).toThrow("at least 32 characters");
  });

  it("verifies signed tokens and rejects tampering", () => {
    vi.stubEnv("JWT_SECRET", "test-only-secret-with-at-least-32-characters");
    const token = createAccessToken(17);
    const [header, payload, signature] = token.split(".");
    const tamperedPayload = `${payload.slice(0, -1)}${payload.endsWith("a") ? "b" : "a"}`;

    expect(verifyAccessToken(token).sub).toBe("17");
    expect(() =>
      verifyAccessToken(`${header}.${tamperedPayload}.${signature}`),
    ).toThrow(expect.objectContaining({ status: 401 }));
  });
});

describe("password hashing", () => {
  it("verifies a password without storing it in plaintext", async () => {
    const hash = await hashPassword("exam-planning-password");

    expect(hash).toMatch(/^scrypt\$/);
    await expect(verifyPassword("exam-planning-password", hash)).resolves.toBe(
      true,
    );
    await expect(verifyPassword("incorrect-password", hash)).resolves.toBe(
      false,
    );
  });
});
