"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { ArrowRight, MailCheck } from "lucide-react";
import { Button, Input, Spinner } from "@/components/1_atoms";
import { AuthPageTemplate } from "@/components/4_templates";
import { useSnackbar } from "@/components/4_templates/SnackbarContext";
import { requestPasswordReset } from "@/services/auth.service";
import { validateEmail } from "@/lib/validation";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [pending, setPending] = useState(false);
  const [requested, setRequested] = useState(false);
  const { showSnackbar } = useSnackbar();

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!validateEmail(email)) {
      showSnackbar("Masukkan alamat email yang valid.", { variant: "error", appearance: "solid" });
      return;
    }

    setPending(true);
    try {
      const result = await requestPasswordReset({ email: email.trim() });
      setRequested(true);
      showSnackbar(result.message, { variant: "success", appearance: "solid" });
    } catch (error) {
      showSnackbar(error instanceof Error ? error.message : "Permintaan reset password gagal.", {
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
        <p>
          Ingat passwordmu?{" "}
          <Link href="/login" className="font-semibold text-primary hover:underline">
            Kembali ke login
          </Link>
        </p>
      }
    >
      {requested ? (
        <div className="py-2 text-center" role="status" aria-live="polite">
          <span className="mx-auto grid size-14 place-items-center rounded-full bg-tonal text-primary">
            <MailCheck size={27} aria-hidden="true" />
          </span>
          <h1 className="mt-4 text-2xl font-semibold tracking-tight text-on-surface">
            Periksa emailmu
          </h1>
          <p className="mt-2 text-sm leading-6 text-on-surface-muted">
            Jika alamat tersebut terdaftar, kami akan mengirim tautan untuk mengatur ulang
            password. Tautan berlaku selama 1 jam.
          </p>
          <Button
            type="button"
            variant="outlined"
            size="lg"
            className="mt-6 w-full"
            onClick={() => setRequested(false)}
          >
            Coba alamat email lain
          </Button>
        </div>
      ) : (
        <>
          <header className="mb-6">
            <p className="text-sm font-medium text-primary">Pemulihan akun</p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight text-on-surface">
              Lupa password?
            </h1>
            <p className="mt-2 text-sm leading-6 text-on-surface-muted">
              Masukkan email yang terhubung ke akunmu. Kami akan mengirim tautan untuk membuat
              password baru.
            </p>
          </header>

          <form onSubmit={handleSubmit} className="space-y-4">
            <Input
              id="reset-email"
              label="Email"
              type="email"
              autoComplete="email"
              placeholder="nama@email.com"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
              maxLength={254}
            />
            <Button type="submit" disabled={pending} size="lg" className="w-full">
              {pending ? (
                <>
                  <Spinner className="border-white border-t-transparent" />
                  Mengirim...
                </>
              ) : (
                <>
                  Kirim tautan reset <ArrowRight size={17} />
                </>
              )}
            </Button>
          </form>
        </>
      )}
    </AuthPageTemplate>
  );
}
