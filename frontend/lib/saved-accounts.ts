import type { AuthUser } from "@/services/auth.service";

const STORAGE_KEY = "narakarsa.saved-accounts";

export interface SavedAccount {
  id: string;
  name: string;
  email: string;
  username: string | null;
}

function isSavedAccount(value: unknown): value is SavedAccount {
  if (!value || typeof value !== "object") return false;
  const account = value as Record<string, unknown>;
  return (
    typeof account.id === "string" &&
    typeof account.name === "string" &&
    typeof account.email === "string" &&
    (typeof account.username === "string" || account.username === null)
  );
}

export function getSavedAccounts(): SavedAccount[] {
  const storedValue = window.localStorage.getItem(STORAGE_KEY);
  if (!storedValue) return [];

  let parsed: unknown;
  try {
    parsed = JSON.parse(storedValue);
  } catch (error) {
    throw new Error("Daftar akun tersimpan tidak dapat dibaca.", { cause: error });
  }
  if (!Array.isArray(parsed) || !parsed.every(isSavedAccount)) {
    throw new Error("Format daftar akun tersimpan tidak valid.");
  }
  return parsed;
}

export function rememberAccount(user: AuthUser): void {
  const accounts = getSavedAccounts().filter(
    (account) => account.id !== user.id && account.email !== user.email,
  );
  accounts.unshift({
    id: user.id,
    name: user.name,
    email: user.email,
    username: user.username,
  });
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(accounts.slice(0, 10)));
}

export function forgetSavedAccount(userId: string): void {
  const accounts = getSavedAccounts().filter((account) => account.id !== userId);
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(accounts));
}
