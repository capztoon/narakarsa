import { NextResponse } from "next/server";
import { getBackendApiUrl } from "@/lib/backend-api";
import { getNeonAccessToken } from "@/lib/neon-auth-server";

export async function GET() {
  let token: string | null;
  try {
    token = await getNeonAccessToken();
  } catch (error) {
    console.error("Unable to retrieve a Neon Auth access token.", error);
    return NextResponse.json(
      { error: "Sesi belum dapat diverifikasi. Coba lagi." },
      { status: 503 },
    );
  }
  if (!token) {
    return NextResponse.json({ error: "Belum login." }, { status: 401 });
  }

  let apiResponse: Response;
  try {
    apiResponse = await fetch(getBackendApiUrl("/api/auth/me"), {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    });
  } catch (error) {
    console.error("Unable to verify the current user session.", error);
    return NextResponse.json(
      { error: "Sesi belum dapat diverifikasi. Coba lagi setelah server aktif." },
      { status: 503 },
    );
  }

  let responseBody: unknown;
  try {
    responseBody = await apiResponse.json();
  } catch {
    return NextResponse.json(
      { error: "Server autentikasi mengirim respons yang tidak dapat dibaca." },
      { status: 502 },
    );
  }

  return NextResponse.json(responseBody, {
    status: apiResponse.status,
    headers: { "Cache-Control": "no-store" },
  });
}
