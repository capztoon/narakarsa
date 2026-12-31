"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ChevronRight,
  CircleUserRound,
  Pencil,
  Settings2,
  UserRound,
} from "lucide-react";
import { Avatar, Card, Spinner } from "@/components/1_atoms";
import { AccountSwitcherDrawer } from "@/components/3_organisms/AccountSwitcherDrawer";
import { useSession } from "@/components/4_templates/SessionContext";
import { useSnackbar } from "@/components/4_templates/SnackbarContext";

interface ProfileImageResponse {
  username: string | null;
  avatarUrl: string | null;
}

function isProfileImageResponse(value: unknown): value is ProfileImageResponse {
  if (!value || typeof value !== "object") return false;
  const response = value as Record<string, unknown>;
  return (
    (typeof response.username === "string" || response.username === null) &&
    (typeof response.avatarUrl === "string" || response.avatarUrl === null)
  );
}

function getErrorMessage(value: unknown, fallback: string) {
  if (!value || typeof value !== "object" || !("error" in value)) return fallback;
  return typeof value.error === "string" ? value.error : fallback;
}

export function YouPage() {
  const { user, isLoading } = useSession();
  const { showSnackbar } = useSnackbar();
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [isAccountDrawerOpen, setIsAccountDrawerOpen] = useState(false);

  useEffect(() => {
    if (!user?.username) return;
    let active = true;

    fetch("/api/storage/profile", { cache: "no-store" })
      .then(async (response) => {
        const body: unknown = await response.json().catch(() => undefined);
        if (!response.ok) {
          throw new Error(getErrorMessage(body, "Foto profil belum dapat dimuat."));
        }
        if (!isProfileImageResponse(body)) {
          throw new Error("Data foto profil yang diterima tidak sesuai.");
        }
        return body;
      })
      .then((assets) => {
        if (active && assets.username === user.username) {
          setAvatarUrl(assets.avatarUrl);
        }
      })
      .catch((error: unknown) => {
        if (active) {
          showSnackbar(
            error instanceof Error ? error.message : "Foto profil belum dapat dimuat.",
            { variant: "error", appearance: "solid" },
          );
        }
      });

    return () => {
      active = false;
    };
  }, [showSnackbar, user?.username]);

  if (isLoading || !user) {
    return (
      <div className="flex min-h-48 items-center justify-center gap-2 text-sm text-on-surface-muted" role="status">
        <Spinner />
        Memuat akun...
      </div>
    );
  }

  return (
    <>
      <div className="min-w-0 space-y-5">
        <header>
          <h1 className="text-2xl font-semibold text-on-surface">You</h1>
          <p className="mt-1 text-sm text-on-surface-muted">
            Kelola profil dan akun Narakarsamu.
          </p>
        </header>

        <section aria-labelledby="you-menu-heading">
          <h2 id="you-menu-heading" className="mb-3 text-sm font-semibold text-on-surface">
            Menu
          </h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <Link
              href="/you/edit"
              className="flex min-w-0 items-center gap-3 rounded-2xl border border-outline bg-white p-4 transition hover:bg-surface"
            >
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-tonal text-on-tonal">
                <Pencil className="size-5" aria-hidden="true" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold text-on-surface">Edit profil</span>
                <span className="mt-1 block text-xs text-on-surface-muted">
                  Ubah nama, foto, kontak, dan informasi lainnya.
                </span>
              </span>
              <ChevronRight className="size-5 shrink-0 text-on-surface-muted" aria-hidden="true" />
            </Link>

            {user.username && (
              <Link
                href={`/@${user.username}`}
                className="flex min-w-0 items-center gap-3 rounded-2xl border border-outline bg-white p-4 transition hover:bg-surface"
              >
                <span className="grid size-10 shrink-0 place-items-center rounded-full bg-tonal text-on-tonal">
                  <CircleUserRound className="size-5" aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold text-on-surface">Lihat profil</span>
                  <span className="mt-1 block text-xs text-on-surface-muted">
                    Pratinjau profil yang dilihat orang lain.
                  </span>
                </span>
                <ChevronRight className="size-5 shrink-0 text-on-surface-muted" aria-hidden="true" />
              </Link>
            )}

            <button
              type="button"
              onClick={() => setIsAccountDrawerOpen(true)}
              className="flex min-w-0 items-center gap-3 rounded-2xl border border-outline bg-white p-4 text-left transition hover:bg-surface"
            >
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-tonal text-on-tonal">
                <Settings2 className="size-5" aria-hidden="true" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold text-on-surface">Kelola akun</span>
                <span className="mt-1 block text-xs text-on-surface-muted">
                  Ganti akun, keluar, atau hapus akun.
                </span>
              </span>
              <ChevronRight className="size-5 shrink-0 text-on-surface-muted" aria-hidden="true" />
            </button>
          </div>
        </section>

        <Card variant="outlined" className="flex min-w-0 items-center gap-3 p-4">
          <Avatar src={avatarUrl} name={user.name} size="md" />
          <div className="min-w-0 flex-1">
            <p className="text-xs font-medium text-on-surface-muted">Akun aktif</p>
            <p className="mt-1 truncate text-sm font-semibold text-on-surface">{user.name}</p>
            {user.username && (
              <p className="mt-0.5 break-all text-xs text-on-surface-muted">
                @{user.username}
              </p>
            )}
          </div>
          <UserRound className="size-4 shrink-0 text-on-surface-muted" aria-hidden="true" />
        </Card>
      </div>

      <AccountSwitcherDrawer
        open={isAccountDrawerOpen}
        onClose={() => setIsAccountDrawerOpen(false)}
        user={user}
      />
    </>
  );
}
