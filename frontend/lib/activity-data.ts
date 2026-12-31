export type ActivityKind = "notification" | "inbox";
export type ActivityTab = "main" | "starred" | "deleted";
export type ActivityFilter =
  | "all"
  | "unread"
  | "read"
  | "system"
  | "following"
  | "newest"
  | "oldest";

export interface ActivityRecord {
  id: string;
  title: string;
  detail: string;
  time: string;
  unread: boolean;
  starred: boolean;
  deleted: boolean;
  system?: boolean;
  following?: boolean;
}

export const NOTIFICATION_FILTERS: { value: ActivityFilter; label: string }[] = [
  { value: "all", label: "Semua" },
  { value: "unread", label: "Belum dibaca" },
  { value: "read", label: "Sudah dibaca" },
  { value: "system", label: "Sistem" },
  { value: "following", label: "Mengikuti" },
  { value: "newest", label: "Terbaru" },
  { value: "oldest", label: "Terlama" },
];

export const INBOX_FILTERS: { value: ActivityFilter; label: string }[] = [
  { value: "all", label: "Semua" },
  { value: "unread", label: "Belum dibaca" },
  { value: "read", label: "Sudah dibaca" },
  { value: "newest", label: "Terbaru" },
  { value: "oldest", label: "Terlama" },
];
