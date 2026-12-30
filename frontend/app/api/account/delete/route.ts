import { NextResponse } from "next/server";
import { getBackendApiUrl } from "@/lib/backend-api";
import { getNeonAccessToken, neonAuth } from "@/lib/neon-auth-server";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Permintaan tidak valid." }, { status: 400 });
  }

  const password =
    body && typeof body === "object" && "password" in body &&
    typeof body.password === "string"
      ? body.password
      : "";
  if (!password) {
    return NextResponse.json({ error: "Masukkan password untuk menghapus akun." }, { status: 400 });
  }

  let token: string | null;
  try {
    token = await getNeonAccessToken();
  } catch (error) {
    console.error("Unable to retrieve a Neon Auth access token for account deletion.", error);
    return NextResponse.json(
      { error: "Sesi belum dapat diverifikasi. Coba lagi." },
      { status: 503 },
    );
  }
  if (!token) {
    return NextResponse.json({ error: "Belum login." }, { status: 401 });
  }

  let deletion: Awaited<ReturnType<typeof neonAuth.deleteUser>>;
  try {
    deletion = await neonAuth.deleteUser({ password });
  } catch (error) {
    console.error("Unable to delete the Neon Auth account.", error);
    return NextResponse.json(
      { error: "Layanan autentikasi belum dapat menghapus akun. Coba lagi." },
      { status: 503 },
    );
  }
  if (deletion.error) {
    return NextResponse.json(
      { error: deletion.error.message || "Neon Auth belum dapat menghapus akun." },
      { status: 400 },
    );
  }

  let apiResponse: Response;
  try {
    apiResponse = await fetch(getBackendApiUrl("/api/auth/me"), {
      method: "DELETE",
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    });
  } catch (error) {
    console.error("Neon Auth deleted the user, but profile anonymization failed.", error);
    return NextResponse.json(
      { error: "Akses login sudah dihapus, tetapi profil belum berhasil dianonimkan. Hubungi dukungan." },
      { status: 502 },
    );
  }

  if (!apiResponse.ok) {
    const errorBody: unknown = await apiResponse.json().catch(() => undefined);
    const message =
      errorBody && typeof errorBody === "object" && "error" in errorBody &&
      typeof errorBody.error === "string"
        ? errorBody.error
        : "Profil belum berhasil dianonimkan.";
    console.error("Neon Auth deleted the user, but profile anonymization failed.", message);
    return NextResponse.json(
      { error: `Akses login sudah dihapus, tetapi ${message.toLowerCase()}. Hubungi dukungan.` },
      { status: 502 },
    );
  }

  return new NextResponse(null, { status: 204 });
}
