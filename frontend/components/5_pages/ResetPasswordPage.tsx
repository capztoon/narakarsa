"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { ArrowRight, CircleCheck } from "lucide-react";
import { Button, Spinner } from "@/components/1_atoms";
import { PasswordInput } from "@/components/2_molecules";
import { AuthPageTemplate } from "@/components/4_templates";
import { useSnackbar } from "@/components/4_templates/SnackbarContext";
import { resetPassword } from "@/services/auth.service";
import { validatePassword } from "@/lib/validation";

interface ResetPasswordPageProps {
  token: string;
}

export default function ResetPasswordPage({ token }: ResetPasswordPageProps) {
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [pending, setPending] = useState(false);
  const [completed, setCompleted] = useState(false);
  const { showSnackbar } = useSnackbar();
  const firstPasswordError = validatePassword(password)[0];

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!token) {
      showSnackbar("Tautan reset tidak valid. Minta tautan baru.", {
        variant: "error",
        appearance: "solid",
      });
      return;
    }
    if (firstPasswordError) {
      showSnackbar(firstPasswordError, { variant: "error", appearance: "solid" });
      return;
    }
    if (password !== confirmPassword) {
      showSnackbar("Konfirmasi password tidak sama.", { variant: "error", appearance: "solid" });
      return;
    }

    setPending(true);
    try {
      const result = await resetPassword({ token, password, confirmPassword });
      setCompleted(true);
      setPassword("");
      setConfirmPassword("");
      showSnackbar(result.message, { variant: "success", appearance: "solid" });
    } catch (error) {
      showSnackbar(error instanceof Error ? error.message : "Password gagal diperbarui.", {
        variant: "error",
        appearance: "solid",
      });
    } finally {
      setPending(false);
    }
  }

  return (
    <AuthPageTemplate
      footer={
        completed ? undefined : (
          <p>
            Tautan tidak berfungsi?{" "}
            <Link href="/forgot-password" className="font-semibold text-primary hover:underline">
              Minta tautan baru
            </Link>
          </p>
        )
      }
    >
      {completed ? (
        <div className="py-2 text-center" role="status" aria-live="polite">
          <span className="mx-auto grid size-14 place-items-center rounded-full bg-tonal text-primary">
            <CircleCheck size={27} aria-hidden="true" />
          </span>
          <h1 className="mt-4 text-2xl font-semibold tracking-tight text-on-surface">
            Password berhasil diperbarui
          </h1>
          <p className="mt-2 text-sm leading-6 text-on-surface-muted">
            Masuk kembali menggunakan password barumu.
          </p>
          <Link href="/login" className="mt-6 block">
            <Button size="lg" className="w-full">
              Ke halaman login <ArrowRight size={17} />
            </Button>
          </Link>
        </div>
      ) : (
        <>
          <header className="mb-6">
            <p className="text-sm font-medium text-primary">Pemulihan akun</p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight text-on-surface">
              Buat password baru
            </h1>
            <p className="mt-2 text-sm leading-6 text-on-surface-muted">
              Gunakan password yang kuat dan belum pernah dipakai sebelumnya.
            </p>
          </header>

          {!token && (
            <p
              role="alert"
              className="mb-4 rounded-xl bg-error-container px-4 py-3 text-sm text-on-error-container"
            >
              Tautan reset tidak tersedia atau sudah kedaluwarsa. Minta tautan baru.
            </p>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <PasswordInput
                id="new-password"
                label="Password baru"
                autoComplete="new-password"
                placeholder="Masukkan password baru"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                required
                minLength={8}
              />
              {password && (
                <p className="mt-2 px-1 text-xs text-on-surface-muted" aria-live="polite">
                  {firstPasswordError
                    ? firstPasswordError
                    : "Password memenuhi semua persyaratan."}
                </p>
              )}
            </div>
            <PasswordInput
              id="confirm-password"
              label="Konfirmasi password baru"
              autoComplete="new-password"
              placeholder="Ulangi password baru"
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              required
              minLength={8}
            />
            {confirmPassword && password !== confirmPassword && (
              <p className="-mt-2 px-1 text-xs text-error" role="status">
                Konfirmasi password tidak sama.
              </p>
            )}
            <Button type="submit" disabled={pending || !token} size="lg" className="w-full">
              {pending ? (
                <>
                  <Spinner className="border-white border-t-transparent" />
                  Menyimpan...
                </>
              ) : (
                <>
                  Simpan password baru <ArrowRight size={17} />
                </>
              )}
            </Button>
          </form>
        </>
      )}
    </AuthPageTemplate>
  );
}
