import { randomBytes, scrypt as scryptCallback, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { createHttpError } from "../utils/httpError.js";

const scrypt = promisify(scryptCallback);
const KEY_LENGTH = 64;

export async function hashPassword(password) {
  if (
    typeof password !== "string" ||
    password.length < 8 ||
    password.length > 128
  ) {
    throw createHttpError(400, "Password must be between 8 and 128 characters");
  }

  const salt = randomBytes(16).toString("hex");
  const derivedKey = await scrypt(password, salt, KEY_LENGTH);
  return `scrypt$${salt}$${derivedKey.toString("hex")}`;
}

export async function verifyPassword(password, storedHash) {
  if (
    typeof password !== "string" ||
    password.length > 128 ||
    typeof storedHash !== "string"
  ) {
    return false;
  }

  const [algorithm, salt, expectedHex, ...rest] = storedHash.split("$");
  if (
    algorithm !== "scrypt" ||
    !/^[0-9a-f]{32}$/.test(salt ?? "") ||
    !/^[0-9a-f]{128}$/.test(expectedHex ?? "") ||
    rest.length > 0
  ) {
    return false;
  }

  const expected = Buffer.from(expectedHex, "hex");
  const actual = await scrypt(password, salt, KEY_LENGTH);
  return timingSafeEqual(actual, expected);
}
