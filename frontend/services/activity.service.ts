import { z } from "zod";
import type { ActivityKind, ActivityRecord } from "@/lib/activity-data";

const recordsResponseSchema = z.object({
  records: z.array(
    z.object({
      id: z.string(),
      title: z.string(),
      detail: z.string(),
      time: z.string().datetime(),
      unread: z.boolean(),
      starred: z.boolean(),
      deleted: z.boolean(),
      system: z.boolean(),
      following: z.boolean(),
    }),
  ),
});
const errorSchema = z.object({ error: z.string() });

function formatRelativeTime(value: string) {
  const timestamp = new Date(value).getTime();
  const seconds = Math.round((timestamp - Date.now()) / 1000);
  const absoluteSeconds = Math.abs(seconds);
  const [amount, unit] =
    absoluteSeconds < 60
      ? [seconds, "second"] as const
      : absoluteSeconds < 3600
        ? [Math.round(seconds / 60), "minute"] as const
        : absoluteSeconds < 86400
          ? [Math.round(seconds / 3600), "hour"] as const
          : [Math.round(seconds / 86400), "day"] as const;
  return new Intl.RelativeTimeFormat("id", { numeric: "auto" }).format(
    amount,
    unit,
  );
}

export async function getActivityRecords(
  kind: ActivityKind,
  signal?: AbortSignal,
): Promise<ActivityRecord[]> {
  const backendKind = kind === "notification" ? "notifications" : "inbox";
  let response: Response;
  try {
    response = await fetch(`/api/activity/${backendKind}`, {
      cache: "no-store",
      signal,
    });
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") throw error;
    throw new Error("Tidak dapat memuat aktivitas. Coba lagi.");
  }
  let body: unknown;
  try {
    body = await response.json();
  } catch {
    throw new Error("Server aktivitas mengirim respons yang tidak dapat dibaca.");
  }
  if (!response.ok) {
    const error = errorSchema.safeParse(body);
    throw new Error(error.success ? error.data.error : "Aktivitas gagal dimuat.");
  }
  const parsed = recordsResponseSchema.safeParse(body);
  if (!parsed.success) {
    console.error("Activity API response did not match its schema.", parsed.error);
    throw new Error("Respons server aktivitas tidak sesuai format.");
  }
  return parsed.data.records.map((record) => ({
    ...record,
    time: formatRelativeTime(record.time),
  }));
}

export async function updateActivityRecord(
  kind: ActivityKind,
  id: string,
  action: "read" | "starred" | "deleted",
  value?: boolean,
) {
  const backendKind = kind === "notification" ? "notifications" : "inbox";
  let response: Response;
  try {
    response = await fetch(`/api/activity/${backendKind}/${encodeURIComponent(id)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, ...(value === undefined ? {} : { value }) }),
      cache: "no-store",
    });
  } catch {
    throw new Error("Tidak dapat menyimpan perubahan aktivitas. Coba lagi.");
  }
  if (response.ok) return;
  let body: unknown;
  try {
    body = await response.json();
  } catch {
    throw new Error("Server aktivitas mengirim respons yang tidak dapat dibaca.");
  }
  const error = errorSchema.safeParse(body);
  throw new Error(error.success ? error.data.error : "Perubahan aktivitas gagal disimpan.");
}
