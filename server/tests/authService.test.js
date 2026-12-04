import { beforeEach, describe, expect, it, vi } from "vitest";

const services = vi.hoisted(() => ({
  listUsers: vi.fn(),
  listStudents: vi.fn(),
  listTeachers: vi.fn(),
  listUserRoles: vi.fn(),
  getRole: vi.fn(),
  verifyPassword: vi.fn(),
}));

vi.mock("../src/services/users.js", () => ({
  default: { list: services.listUsers },
}));
vi.mock("../src/services/students.js", () => ({
  default: { list: services.listStudents },
}));
vi.mock("../src/services/teachers.js", () => ({
  default: { list: services.listTeachers },
}));
vi.mock("../src/services/user_roles.js", () => ({
  default: { list: services.listUserRoles },
}));
vi.mock("../src/services/roles.js", () => ({
  default: { getById: services.getRole },
}));
vi.mock("../src/services/passwords.js", () => ({
  verifyPassword: services.verifyPassword,
}));

import { login } from "../src/services/auth.js";

describe("auth service", () => {
  beforeEach(() => {
    vi.stubEnv("JWT_SECRET", "test-only-secret-with-at-least-32-characters");
    services.listUsers.mockReset();
    services.listStudents.mockReset().mockResolvedValue([]);
    services.listTeachers.mockReset().mockResolvedValue([]);
    services.listUserRoles.mockReset().mockResolvedValue([{ role_id: 4 }]);
    services.getRole.mockReset().mockResolvedValue({ name: "etudiant" });
    services.verifyPassword.mockReset().mockResolvedValue(true);
  });

  it("accepts the frontend login fields and returns its expected user shape", async () => {
    services.listUsers.mockResolvedValue([
      {
        id: 21,
        email: "student@example.test",
        first_name: "Amina",
        last_name: "Benali",
        password_hash: "scrypt$stored-hash",
        is_active: true,
      },
    ]);

    const result = await login({
      identifiant: "student@example.test",
      motDePasse: "correct-password",
    });

    expect(result.token).toEqual(expect.any(String));
    expect(result.utilisateur).toEqual({
      id: 21,
      nom: "Amina Benali",
      roles: ["etudiant"],
    });
    expect(JSON.stringify(result)).not.toContain("password_hash");
    expect(services.verifyPassword).toHaveBeenCalledWith(
      "correct-password",
      "scrypt$stored-hash",
    );
  });

  it("returns a generic authentication error for an invalid password", async () => {
    services.listUsers.mockResolvedValue([
      {
        id: 21,
        password_hash: "scrypt$stored-hash",
        is_active: true,
      },
    ]);
    services.verifyPassword.mockResolvedValue(false);

    await expect(
      login({ email: "student@example.test", password: "wrong-password" }),
    ).rejects.toMatchObject({
      status: 401,
      message: "Invalid email or password",
    });
  });
});
