"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { ArrowRight } from "lucide-react";
import { Button, Input, Spinner } from "@/components/1_atoms";
import { PasswordInput } from "@/components/2_molecules";
import { AuthPageTemplate } from "@/components/4_templates";
import { AuthRequestError, submitAuth } from "@/services/auth.service";
import { useSession } from "@/components/4_templates/SessionContext";
import { useSnackbar } from "@/components/4_templates/SnackbarContext";
import { validateEmail } from "@/lib/validation";
import { uploadPendingRegistrationAvatar } from "@/lib/pending-registration-avatar";

export default function AuthFormPage() {
  const router = useRouter();
  const { user: sessionUser, isLoading: isSessionLoading, setUser: setSessionUser } = useSession();
  const { showSnackbar } = useSnackbar();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [pending, setPending] = useState(false);

  useEffect(() => {
    const savedEmail = new URLSearchParams(window.location.search).get("email");
    if (savedEmail) setEmail(savedEmail);
  }, []);

  useEffect(() => {
    if (!isSessionLoading && sessionUser) {
      router.replace("/");
    }
  }, [isSessionLoading, router, sessionUser]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!validateEmail(email)) {
      showSnackbar("Masukkan alamat email yang valid.", {
        variant: "error",
        appearance: "solid",
      });
      return;
    }
    if (!password) {
      showSnackbar("Password wajib diisi.", { variant: "error", appearance: "solid" });
      return;
    }
    setPending(true);

    try {
      const data = await submitAuth("login", { email: email.trim(), password });
      setPassword("");
      let avatarUploadError: string | null = null;
      let avatarUploaded = false;
      try {
        avatarUploaded =
          (await uploadPendingRegistrationAvatar(data.user.email)) !== null;
      } catch (error) {
        console.error("Unable to upload the pending registration avatar.", error);
        avatarUploadError =
          error instanceof Error ? error.message : "Foto profil belum dapat diunggah.";
      }

      setSessionUser(data.user);
      showSnackbar(
        avatarUploadError
          ? `Berhasil masuk, tetapi foto profil belum terunggah: ${avatarUploadError}`
          : avatarUploaded
            ? "Berhasil masuk. Foto profil berhasil diunggah."
            : "Berhasil masuk.",
        { variant: avatarUploadError ? "error" : "success", appearance: "solid" },
      );
      router.replace("/");
      router.refresh();
    } catch (err) {
      if (err instanceof AuthRequestError && err.code === "EMAIL_NOT_VERIFIED") {
        showSnackbar("Email belum diverifikasi. Masukkan kode yang dikirim ke emailmu.", {
          variant: "error",
          appearance: "solid",
        });
        router.push(`/verify-email?email=${encodeURIComponent(email.trim())}`);
      } else {
        showSnackbar(err instanceof Error ? err.message : "Terjadi kesalahan.", {
          variant: "error",
          appearance: "solid",
        });
      }
    } finally {
      setPending(false);
    }
  }

  const footerContent = (
    <div className="space-y-2">
      <p>
        <Link href="/forgot-password" className="font-medium text-primary hover:underline">
          Lupa password?
        </Link>
      </p>
      <p>
        Belum punya akun?{" "}
        <Link
          href="/register"
          className="font-semibold text-primary underline-offset-4 hover:underline"
        >
          Daftar
        </Link>
      </p>
    </div>
  );

  return (
    <AuthPageTemplate footer={footerContent}>
      <div className="mb-6">
        <p className="text-sm font-medium text-primary">Selamat datang kembali</p>
        <h2 className="mt-1 text-2xl font-semibold tracking-tight text-on-surface">
          Masuk ke akunmu
        </h2>
        <p className="mt-2 text-sm leading-6 text-on-surface-muted">
          Masukkan email dan password untuk melanjutkan.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          id="email"
          label="Email"
          type="email"
          autoComplete="email"
          placeholder="nama@email.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          maxLength={254}
        />

        <PasswordInput
          id="password"
          autoComplete="current-password"
          placeholder="Masukkan password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          minLength={1}
        />
        <Button type="submit" disabled={pending} size="lg" className="w-full">
          {pending ? (
            <>
              <Spinner className="border-white border-t-transparent" />
              Memproses...
            </>
          ) : (
            <>
              Masuk
              <ArrowRight size={17} />
            </>
          )}
        </Button>
      </form>
    </AuthPageTemplate>
  );
}