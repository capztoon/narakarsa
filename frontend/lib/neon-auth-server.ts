import "server-only";
import { createNeonAuth } from "@neon/auth/next/server";

const baseUrl = process.env.NEON_AUTH_BASE_URL;
const cookieSecret = process.env.NEON_AUTH_COOKIE_SECRET;

if (!baseUrl) {
  throw new Error("Missing required environment variable: NEON_AUTH_BASE_URL");
}
if (!cookieSecret || cookieSecret.length < 32) {
  throw new Error("NEON_AUTH_COOKIE_SECRET must contain at least 32 characters");
}

export const neonAuth = createNeonAuth({
  baseUrl,
  cookies: { secret: cookieSecret },
});

export async function getNeonAccessToken(): Promise<string | null> {
  const { data: session, error: sessionError } = await neonAuth.getSession();
  if (sessionError) {
    throw new Error(`Unable to read Neon Auth session: ${sessionError.message}`);
  }
  if (!session?.user) return null;

  const { data, error } = await neonAuth.token();
  if (error) throw new Error(`Unable to retrieve Neon Auth access token: ${error.message}`);
  return data?.token ?? null;
}
