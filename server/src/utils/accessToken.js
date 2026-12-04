import { createHmac, timingSafeEqual } from "node:crypto";
import { createHttpError } from "./httpError.js";

const TOKEN_LIFETIME_SECONDS = 60 * 60;

export function validateJwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error(
      "JWT_SECRET is required and must contain at least 32 characters. Configure it in the project .env file.",
    );
  }
  return secret;
}

function sign(payload, secret) {
  return createHmac("sha256", secret)
    .update(payload)
    .digest("base64url");
}

export function createAccessToken(userId) {
  const header = Buffer.from(
    JSON.stringify({ alg: "HS256", typ: "JWT" }),
  ).toString("base64url");
  const payload = Buffer.from(
    JSON.stringify({
      sub: String(userId),
      exp: Math.floor(Date.now() / 1000) + TOKEN_LIFETIME_SECONDS,
    }),
  ).toString("base64url");
  const signingInput = `${header}.${payload}`;

  return `${signingInput}.${sign(signingInput, validateJwtSecret())}`;
}

export function verifyAccessToken(token) {
  const unauthorized = () => createHttpError(401, "Invalid or expired token");
  if (typeof token !== "string" || token.length > 4096) {
    throw unauthorized();
  }

  const [header, payload, signature, ...rest] = token.split(".");
  if (!header || !payload || !signature || rest.length > 0) {
    throw unauthorized();
  }

  const signingInput = `${header}.${payload}`;
  const expected = Buffer.from(sign(signingInput, validateJwtSecret()));
  const received = Buffer.from(signature);
  if (
    expected.length !== received.length ||
    !timingSafeEqual(expected, received)
  ) {
    throw unauthorized();
  }

  let tokenHeader;
  let claims;
  try {
    tokenHeader = JSON.parse(Buffer.from(header, "base64url").toString("utf8"));
    claims = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
  } catch {
    throw unauthorized();
  }

  if (
    tokenHeader?.alg !== "HS256" ||
    tokenHeader?.typ !== "JWT" ||
    !claims ||
    typeof claims.sub !== "string" ||
    !/^[1-9]\d*$/.test(claims.sub) ||
    !Number.isSafeInteger(claims.exp) ||
    claims.exp <= Math.floor(Date.now() / 1000)
  ) {
    throw unauthorized();
  }

  return claims;
}
