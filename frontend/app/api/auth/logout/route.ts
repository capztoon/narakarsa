import { NextResponse } from "next/server";
import { neonAuth } from "@/lib/neon-auth-server";

export async function POST() {
  const { error } = await neonAuth.signOut();
  if (error) {
    console.error("Unable to end the Neon Auth session.", error);
    return NextResponse.json({ error: "Keluar gagal. Coba lagi." }, { status: 502 });
  }
  return new NextResponse(null, { status: 204 });
}
