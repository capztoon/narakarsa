import {
  createRemoteJWKSet,
  jwtVerify,
  type JWTPayload,
} from "jose";
import { requiredEnv } from "../config";

let remoteJwks: ReturnType<typeof createRemoteJWKSet> | undefined;

function getAuthConfiguration() {
  const baseUrl = requiredEnv("NEON_AUTH_BASE_URL").replace(/\/+$/, "");
  const parsedBaseUrl = new URL(baseUrl);
  if (parsedBaseUrl.protocol !== "https:" && parsedBaseUrl.hostname !== "localhost") {
    throw new Error("NEON_AUTH_BASE_URL must use HTTPS outside localhost");
  }

  if (!remoteJwks) {
    remoteJwks = createRemoteJWKSet(
      new URL(`${baseUrl}/.well-known/jwks.json`),
    );
  }

  return { baseUrl, authOrigin: parsedBaseUrl.origin, remoteJwks };
}

export async function verifyNeonAccessToken(token: string): Promise<JWTPayload> {
  const { authOrigin, remoteJwks: jwks } = getAuthConfiguration();
  const { payload } = await jwtVerify(token, jwks, {
    issuer: authOrigin,
    audience: authOrigin,
  });
  return payload;
}
