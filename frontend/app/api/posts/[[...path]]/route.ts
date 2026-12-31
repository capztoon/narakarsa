import { NextResponse } from "next/server";
import { getBackendApiUrl } from "@/lib/backend-api";
import { getNeonAccessToken } from "@/lib/neon-auth-server";

interface RouteContext {
  params: Promise<{ path?: string[] }>;
}

async function proxyPostRequest(request: Request, context: RouteContext) {
  let token: string | null;
  try {
    token = await getNeonAccessToken();
  } catch (error) {
    console.error("Unable to retrieve a Neon Auth token for a post request.", error);
    return NextResponse.json(
      { error: "Sesi belum dapat diverifikasi. Coba lagi." },
      { status: 503 },
    );
  }

  const { path = [] } = await context.params;
  const pathSuffix = path.map(encodeURIComponent).join("/");
  const search = new URL(request.url).search;
  const backendUrl = getBackendApiUrl(`/api/posts${pathSuffix ? `/${pathSuffix}` : ""}${search}`);
  const headers = new Headers();
  if (token) headers.set("Authorization", `Bearer ${token}`);
  let body: string | undefined;
  if (request.method !== "GET" && request.method !== "HEAD") {
    const contentType = request.headers.get("content-type");
    if (contentType) headers.set("Content-Type", contentType);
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
    console.error("Unable to reach the posts backend.", error);
    return NextResponse.json(
      { error: "Tidak dapat terhubung ke server postingan. Coba lagi." },
      { status: 503 },
    );
  }

  if (apiResponse.status === 204) {
    return new NextResponse(null, {
      status: 204,
      headers: { "Cache-Control": "no-store" },
    });
  }
  let responseBody: unknown;
  try {
    responseBody = await apiResponse.json();
  } catch {
    return NextResponse.json(
      { error: "Server postingan mengirim respons yang tidak dapat dibaca." },
      { status: 502 },
    );
  }

  return NextResponse.json(responseBody, {
    status: apiResponse.status,
    headers: { "Cache-Control": "no-store" },
  });
}

export const GET = proxyPostRequest;
export const POST = proxyPostRequest;
export const PUT = proxyPostRequest;
export const DELETE = proxyPostRequest;
