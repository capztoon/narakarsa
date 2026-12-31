import { z } from "zod";
import type { ConnectionAccount } from "@/lib/connection-data";

const accountsResponseSchema = z.object({
  accounts: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      handle: z.string(),
      category: z.string(),
    }),
  ),
});
const errorSchema = z.object({ error: z.string() });

export async function getConnections(
  kind: "followers" | "following",
  signal?: AbortSignal,
): Promise<ConnectionAccount[]> {
  let response: Response;
  try {
    response = await fetch(`/api/connections?kind=${kind}`, {
      cache: "no-store",
      signal,
    });
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") throw error;
    throw new Error("Tidak dapat memuat daftar koneksi. Coba lagi.");
  }
  let body: unknown;
  try {
    body = await response.json();
  } catch {
    throw new Error("Server koneksi mengirim respons yang tidak dapat dibaca.");
  }
  if (!response.ok) {
    const error = errorSchema.safeParse(body);
    throw new Error(error.success ? error.data.error : "Daftar koneksi gagal dimuat.");
  }
  const result = accountsResponseSchema.safeParse(body);
  if (!result.success) {
    console.error("Connections API response did not match its schema.", result.error);
    throw new Error("Respons server koneksi tidak sesuai format.");
  }
  return result.data.accounts;
}

async function updateFollow(username: string, method: "POST" | "DELETE") {
  let response: Response;
  try {
    response = await fetch(`/api/connections/${encodeURIComponent(username)}`, {
      method,
      cache: "no-store",
    });
  } catch {
    throw new Error("Tidak dapat memperbarui koneksi. Coba lagi.");
  }
  if (response.ok) return;
  let body: unknown;
  try {
    body = await response.json();
  } catch {
    throw new Error("Server koneksi mengirim respons yang tidak dapat dibaca.");
  }
  const error = errorSchema.safeParse(body);
  throw new Error(error.success ? error.data.error : "Koneksi gagal diperbarui.");
}

export function followAccount(username: string) {
  return updateFollow(username, "POST");
}

export function unfollowAccount(username: string) {
  return updateFollow(username, "DELETE");
}
