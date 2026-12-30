import { NextResponse } from "next/server";
import { getBackendApiUrl } from "@/lib/backend-api";
import { getNeonAccessToken } from "@/lib/neon-auth-server";

const MAX_IMAGE_SIZE = 5 * 1024 * 1024;
const IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ image: string }> },
) {
  const { image } = await params;
  if (image !== "avatar" && image !== "cover") {
    return NextResponse.json({ error: "Jenis foto tidak dikenal." }, { status: 404 });
  }

  const contentType = request.headers.get("content-type")?.split(";")[0].trim().toLowerCase();
  if (!contentType || !IMAGE_TYPES.has(contentType)) {
    return NextResponse.json(
      { error: "Gunakan foto JPEG, PNG, atau WebP." },
      { status: 415 },
    );
  }

  const contentLength = Number(request.headers.get("content-length") ?? 0);
  if (contentLength > MAX_IMAGE_SIZE) {
    return NextResponse.json({ error: "Ukuran foto maksimal 5 MB." }, { status: 413 });
  }

  let token: string | null;
  try {
    token = await getNeonAccessToken();
  } catch (error) {
    console.error("Unable to retrieve a Neon Auth access token for profile image upload.", error);
    return NextResponse.json(
      { error: "Sesi belum dapat diverifikasi. Coba lagi." },
      { status: 503 },
    );
  }
  if (!token) {
    return NextResponse.json({ error: "Silakan masuk untuk mengganti foto." }, { status: 401 });
  }

  const body = Buffer.from(await request.arrayBuffer());
  if (body.length > MAX_IMAGE_SIZE) {
    return NextResponse.json({ error: "Ukuran foto maksimal 5 MB." }, { status: 413 });
  }
  if (body.length === 0) {
    return NextResponse.json({ error: "Pilih foto terlebih dahulu." }, { status: 400 });
  }

  let response: Response;
  try {
    response = await fetch(getBackendApiUrl(`/api/storage/profile/${image}`), {
      method: "PUT",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": contentType,
      },
      body,
      cache: "no-store",
    });
  } catch (error) {
    console.error("Unable to upload profile image.", error);
    return NextResponse.json(
      { error: "Foto belum dapat diunggah. Pastikan backend sedang berjalan." },
      { status: 503 },
    );
  }

  let responseBody: unknown;
  try {
    responseBody = await response.json();
  } catch {
    return NextResponse.json(
      { error: "Respons server penyimpanan tidak dapat dibaca." },
      { status: 502 },
    );
  }

  return NextResponse.json(responseBody, {
    status: response.status,
    headers: { "Cache-Control": "no-store" },
  });
}
