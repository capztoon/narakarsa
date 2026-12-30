import { NextResponse } from "next/server";
import { getBackendApiUrl } from "@/lib/backend-api";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ kind: string }> },
) {
  const { kind } = await params;
  const backendPath =
    kind === "customer"
      ? "/api/auth/register-profile"
      : kind === "vendor"
        ? "/api/auth/vendor-register-profile"
        : null;

  if (!backendPath) {
    return NextResponse.json({ error: "Jenis profil tidak dikenal." }, { status: 404 });
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "Data permintaan tidak valid." }, { status: 400 });
  }

  let response: Response;
  try {
    response = await fetch(getBackendApiUrl(backendPath), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      cache: "no-store",
    });
  } catch (error) {
    console.error("Unable to reach the profile backend.", error);
    return NextResponse.json(
      { error: "Tidak dapat terhubung ke server. Coba lagi." },
      { status: 503 },
    );
  }

  let body: unknown;
  try {
    body = await response.json();
  } catch {
    return NextResponse.json(
      { error: "Server profil mengirim respons yang tidak dapat dibaca." },
      { status: 502 },
    );
  }

  return NextResponse.json(body, {
    status: response.status,
    headers: { "Cache-Control": "no-store" },
  });
}
