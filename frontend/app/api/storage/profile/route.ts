import { NextResponse } from "next/server";
import { getBackendApiUrl } from "@/lib/backend-api";
import { getNeonAccessToken } from "@/lib/neon-auth-server";

export async function GET() {
  let token: string | null;
  try {
    token = await getNeonAccessToken();
  } catch (error) {
    console.error("Unable to retrieve a Neon Auth access token for profile images.", error);
    return NextResponse.json(
      { error: "Sesi belum dapat diverifikasi. Coba lagi." },
      { status: 503 },
    );
  }
  if (!token) {
    return NextResponse.json({ error: "Belum login." }, { status: 401 });
  }

  let response: Response;
  try {
    response = await fetch(getBackendApiUrl("/api/storage/profile"), {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    });
  } catch (error) {
    console.error("Unable to load profile images.", error);
    return NextResponse.json(
      { error: "Foto profil belum dapat dimuat. Coba lagi." },
      { status: 503 },
    );
  }

  let body: unknown;
  try {
    body = await response.json();
  } catch {
    return NextResponse.json(
      { error: "Respons server penyimpanan tidak dapat dibaca." },
      { status: 502 },
    );
  }

  return NextResponse.json(body, {
    status: response.status,
    headers: { "Cache-Control": "no-store" },
  });
}
