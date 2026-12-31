import { NextResponse } from "next/server";
import { getBackendApiUrl } from "@/lib/backend-api";
import { getNeonAccessToken } from "@/lib/neon-auth-server";

async function proxyProfileRequest(
  request: Request,
  { params }: { params: Promise<{ username: string }> },
) {
  const { username } = await params;
  let token: string | null;
  try {
    token = await getNeonAccessToken();
  } catch (error) {
    console.error("Unable to retrieve a Neon Auth access token for a profile.", error);
    return NextResponse.json(
      { error: "Sesi belum dapat diverifikasi. Coba lagi." },
      { status: 503 },
    );
  }
  let apiResponse: Response;
  try {
    apiResponse = await fetch(
      getBackendApiUrl(`/api/profiles/${encodeURIComponent(username)}`),
      {
        method: request.method,
        headers: {
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
          ...(request.method !== "GET"
            ? { "Content-Type": "application/json" }
            : {}),
        },
        ...(request.method !== "GET" ? { body: await request.text() } : {}),
        cache: "no-store",
      },
    );
  } catch (error) {
    console.error("Unable to load the requested profile.", error);
    return NextResponse.json(
      { error: "Tidak dapat menghubungi server profil. Coba lagi." },
      { status: 503 },
    );
  }

  let body: unknown;
  try {
    body = await apiResponse.json();
  } catch {
    return NextResponse.json(
      { error: "Server profil mengirim respons yang tidak dapat dibaca." },
      { status: 502 },
    );
  }

  return NextResponse.json(body, {
    status: apiResponse.status,
    headers: { "Cache-Control": "no-store" },
  });
}

export const GET = proxyProfileRequest;
export const PATCH = proxyProfileRequest;
