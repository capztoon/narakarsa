"use client";

import { useState } from "react";
import { LogOut, Plus, Repeat2, Trash2 } from "lucide-react";
import { Avatar, Button, Input, Spinner } from "@/components/1_atoms";
import { BottomDrawer } from "@/components/2_molecules";
import { useSession } from "@/components/4_templates/SessionContext";
import { useSnackbar } from "@/components/4_templates/SnackbarContext";
import {
  forgetSavedAccount,
  getSavedAccounts,
  type SavedAccount,
} from "@/lib/saved-accounts";
import type { AuthUser } from "@/services/auth.service";
import { useRouter } from "next/navigation";

function getErrorMessage(value: unknown, fallback: string) {
  if (!value || typeof value !== "object" || !("error" in value)) return fallback;
  return typeof value.error === "string" ? value.error : fallback;
}

export function AccountSwitcherDrawer({
  open,
  onClose,
  user,
}: {
  open: boolean;
  onClose: () => void;
  user: AuthUser;
}) {
  const router = useRouter();
  const { signOut, setUser } = useSession();
  const { showSnackbar } = useSnackbar();
  const [accountState] = useState(() => {
    try {
      const saved = getSavedAccounts();
      if (!saved.some((account) => account.id === user.id)) {
        saved.unshift({
          id: user.id,
          name: user.name,
          email: user.email,
          username: user.username,
        });
      }
      return { accounts: saved, error: "" };
    } catch (error) {
      return {
        accounts: [
          { id: user.id, name: user.name, email: user.email, username: user.username },
        ],
        error:
          error instanceof Error ? error.message : "Daftar akun belum dapat dibaca.",
      };
    }
  });
  const [isDeletePromptOpen, setIsDeletePromptOpen] = useState(false);
  const [deletePassword, setDeletePassword] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);

  async function switchToAccount(account: SavedAccount) {
    if (account.id === user.id) return;
    try {
      await signOut();
      router.replace(`/login?email=${encodeURIComponent(account.email)}`);
      router.refresh();
    } catch (error) {
      showSnackbar(
        error instanceof Error ? error.message : "Tidak dapat keluar dari akun aktif.",
        { variant: "error", appearance: "solid" },
      );
    }
  }

  async function addAccount() {
    try {
      await signOut();
      router.replace("/login");
      router.refresh();
    } catch (error) {
      showSnackbar(
        error instanceof Error ? error.message : "Tidak dapat keluar dari akun aktif.",
        { variant: "error", appearance: "solid" },
      );
    }
  }

  async function logOut() {
    try {
      await signOut();
      router.replace("/login");
      router.refresh();
    } catch (error) {
      showSnackbar(
        error instanceof Error ? error.message : "Tidak dapat keluar. Coba lagi.",
        { variant: "error", appearance: "solid" },
      );
    }
  }

  async function deleteAccount() {
    if (!deletePassword) {
      showSnackbar("Masukkan password untuk menghapus akun.", {
        variant: "error",
        appearance: "solid",
      });
      return;
    }
    setIsDeleting(true);
    try {
      const response = await fetch("/api/account/delete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: deletePassword }),
        cache: "no-store",
      });
      const body: unknown = await response.json().catch(() => undefined);
      if (!response.ok) {
        throw new Error(getErrorMessage(body, "Akun belum dapat dihapus."));
      }

      try {
        forgetSavedAccount(user.id);
      } catch (error) {
        console.error("Deleted account could not be removed from local storage.", error);
      }
      setUser(null);
      onClose();
      router.replace("/login");
      router.refresh();
    } catch (error) {
      showSnackbar(
        error instanceof Error ? error.message : "Akun belum dapat dihapus.",
        { variant: "error", appearance: "solid" },
      );
    } finally {
      setDeletePassword("");
      setIsDeleting(false);
    }
  }

  return (
    <BottomDrawer
      open={open}
      onClose={() => {
        setIsDeletePromptOpen(false);
        onClose();
      }}
      title="Akun"
    >
      <div className="space-y-5">
        <section aria-labelledby="saved-accounts-heading">
          <h3 id="saved-accounts-heading" className="mb-2 text-sm font-semibold text-on-surface">
            Akun di perangkat ini
          </h3>
          <p className="mb-3 text-xs leading-5 text-on-surface-muted">
            Hanya nama dan email yang disimpan di perangkat ini. Untuk berpindah akun, masukkan
            password lagi.
          </p>
          {accountState.error && (
            <p className="mb-3 text-xs text-danger" role="alert">
              {accountState.error}
            </p>
          )}
          <div className="space-y-2">
            {accountState.accounts.map((account) => {
              const isActive = account.id === user.id;
              return (
                <div
                  key={account.id}
                  className="flex min-w-0 items-center gap-3 rounded-2xl border border-outline p-3"
                >
                  <Avatar name={account.name} size="sm" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-on-surface">{account.name}</p>
                    <p className="truncate text-xs text-on-surface-muted">{account.email}</p>
                  </div>
                  {isActive ? (
                    <span className="text-xs font-medium text-primary">Aktif</span>
                  ) : (
                    <Button
                      type="button"
                      variant="outlined"
                      size="sm"
                      onClick={() => void switchToAccount(account)}
                    >
                      <Repeat2 className="size-3.5" aria-hidden="true" />
                      Ganti
                    </Button>
                  )}
                </div>
              );
            })}
          </div>
          <Button
            type="button"
            variant="tonal"
            size="sm"
            className="mt-3"
            onClick={() => void addAccount()}
          >
            <Plus className="size-4" aria-hidden="true" />
            Tambah akun
          </Button>
        </section>

        <section className="space-y-2 border-t border-outline pt-4" aria-label="Aksi akun">
          <Button type="button" variant="outlined" className="w-full" onClick={() => void logOut()}>
            <LogOut className="size-4" aria-hidden="true" />
            Keluar
          </Button>
          {!isDeletePromptOpen ? (
            <Button
              type="button"
              variant="danger"
              className="w-full"
              onClick={() => setIsDeletePromptOpen(true)}
            >
              <Trash2 className="size-4" aria-hidden="true" />
              Hapus akun
            </Button>
          ) : (
            <div className="space-y-3 rounded-2xl border border-danger/30 bg-danger/5 p-4">
              <p className="text-xs leading-5 text-on-surface">
                Akses login dan data pribadi profil akan dihapus. Riwayat pesanan/pembayaran
                dipertahankan dengan identitas yang dianonimkan.
              </p>
              <Input
                id="delete-account-password"
                label="Password akun"
                type="password"
                autoComplete="current-password"
                value={deletePassword}
                onChange={(event) => setDeletePassword(event.target.value)}
                disabled={isDeleting}
              />
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outlined"
                  className="flex-1"
                  disabled={isDeleting}
                  onClick={() => {
                    setIsDeletePromptOpen(false);
                    setDeletePassword("");
                  }}
                >
                  Batal
                </Button>
                <Button
                  type="button"
                  variant="danger"
                  className="flex-1"
                  disabled={isDeleting}
                  onClick={() => void deleteAccount()}
                >
                  {isDeleting ? <Spinner className="border-white border-t-transparent" /> : null}
                  Hapus permanen
                </Button>
              </div>
            </div>
          )}
        </section>
      </div>
    </BottomDrawer>
  );
}
