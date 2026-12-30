import { NextResponse } from "next/server";
import { getBackendApiUrl } from "@/lib/backend-api";
import { getNeonAccessToken } from "@/lib/neon-auth-server";

interface RouteContext {
  params: Promise<{ path?: string[] }>;
}

async function proxyOrderRequest(request: Request, context: RouteContext) {
  let token: string | null;
  try {
    token = await getNeonAccessToken();
  } catch (error) {
    console.error("Unable to retrieve a Neon Auth token for an order request.", error);
    return NextResponse.json(
      { error: "Sesi belum dapat diverifikasi. Coba lagi." },
      { status: 503 },
    );
  }
  if (!token) {
    return NextResponse.json({ error: "Silakan masuk untuk melanjutkan." }, { status: 401 });
  }

  const { path = [] } = await context.params;
  const pathSuffix = path.map(encodeURIComponent).join("/");
  const search = new URL(request.url).search;
  const backendUrl = getBackendApiUrl(`/api/orders${pathSuffix ? `/${pathSuffix}` : ""}${search}`);
  const headers = new Headers({ Authorization: `Bearer ${token}` });
  let body: string | undefined;
  if (request.method === "POST") {
    headers.set("Content-Type", "application/json");
    body = await request.text();
  }

  let apiResponse: Response;
  try {
    apiResponse = await fetch(backendUrl, {
      method: request.method,
      headers,
      body,
      cache: "no-store",
    });
  } catch (error) {
    console.error("Unable to reach the order backend.", error);
    return NextResponse.json(
      { error: "Tidak dapat terhubung ke server pesanan. Coba lagi." },
      { status: 503 },
    );
  }

  let responseBody: unknown;
  try {
    responseBody = await apiResponse.json();
  } catch {
    return NextResponse.json(
      { error: "Server pesanan mengirim respons yang tidak dapat dibaca." },
      { status: 502 },
    );
  }

  return NextResponse.json(responseBody, {
    status: apiResponse.status,
    headers: { "Cache-Control": "no-store" },
  });
}

export const GET = proxyOrderRequest;
export const POST = proxyOrderRequest;
