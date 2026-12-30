"use client";

import Link from "next/link";
import { useRef, useState, type ClipboardEvent, type FormEvent, type KeyboardEvent } from "react";
import { ArrowRight, MailCheck } from "lucide-react";
import { Button, Spinner } from "@/components/1_atoms";
import { AuthPageTemplate } from "@/components/4_templates";
import { useSnackbar } from "@/components/4_templates/SnackbarContext";
import { resendVerification, verifyEmail } from "@/services/auth.service";
import { validateEmail } from "@/lib/validation";

interface VerifyEmailPageProps {
  initialEmail: string;
  emailSent: boolean;
}

export default function VerifyEmailPage({
  initialEmail,
  emailSent,
}: VerifyEmailPageProps) {
  const email = initialEmail;
  const [digits, setDigits] = useState(() => Array.from({ length: 6 }, () => ""));
  const [deliveryWarning, setDeliveryWarning] = useState(!emailSent);
  const [pending, setPending] = useState(false);
  const [resending, setResending] = useState(false);
  const [verified, setVerified] = useState(false);
  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);
  const verificationPendingRef = useRef(false);
  const { showSnackbar } = useSnackbar();
  const code = digits.join("");

  function updateDigit(index: number, rawValue: string) {
    const digit = rawValue.replace(/\D/g, "").slice(-1);
    const nextDigits = digits.map((value, digitIndex) =>
      digitIndex === index ? digit : value,
    );
    setDigits(nextDigits);
    if (digit && index < 5) inputRefs.current[index + 1]?.focus();
    const nextCode = nextDigits.join("");
    if (nextCode.length === 6 && nextDigits.every(Boolean)) {
      void submitCode(nextCode);
    }
  }

  function handlePaste(event: ClipboardEvent<HTMLInputElement>) {
    event.preventDefault();
    const pastedCode = event.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    const nextDigits = Array.from({ length: 6 }, (_, index) => pastedCode[index] ?? "");
    setDigits(nextDigits);
    inputRefs.current[Math.max(0, Math.min(pastedCode.length, 6) - 1)]?.focus();
    if (pastedCode.length === 6) void submitCode(pastedCode);
  }

  function handleKeyDown(index: number, event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Backspace" && !digits[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  }

  async function submitCode(codeToVerify: string) {
    if (verificationPendingRef.current || resending) return;
    if (!validateEmail(email)) {
      showSnackbar("Masukkan alamat email yang valid.", { variant: "error", appearance: "solid" });
      return;
    }
    if (codeToVerify.length !== 6) {
      showSnackbar("Masukkan kode verifikasi enam digit.", { variant: "error", appearance: "solid" });
      return;
    }

    verificationPendingRef.current = true;
    setPending(true);
    try {
      const result = await verifyEmail({ email: email.trim(), code: codeToVerify });
      setVerified(true);
      setDigits(Array.from({ length: 6 }, () => ""));
      showSnackbar(result.message, { variant: "success", appearance: "solid" });
    } catch (error) {
      showSnackbar(error instanceof Error ? error.message : "Verifikasi email gagal.", {
        variant: "error",
        appearance: "solid",
      });
    } finally {
      verificationPendingRef.current = false;
      setPending(false);
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void submitCode(code);
  }

  async function handleResend() {
    if (pending) return;
    if (!validateEmail(email)) {
      showSnackbar("Masukkan alamat email yang valid.", { variant: "error", appearance: "solid" });
      return;
    }

    setResending(true);
    try {
      const result = await resendVerification({ email: email.trim() });
      setDeliveryWarning(false);
      setDigits(Array.from({ length: 6 }, () => ""));
      showSnackbar(result.message, { variant: "success", appearance: "solid" });
    } catch (error) {
      showSnackbar(error instanceof Error ? error.message : "Kode verifikasi gagal dikirim.", {
        variant: "error",
        appearance: "solid",
      });
    } finally {
      setResending(false);
    }
  }

  return (
    <AuthPageTemplate
      footer={
        <p>
          Salah memasukkan email?{" "}
          <Link href="/register" className="font-semibold text-primary hover:underline">
            Daftar ulang
          </Link>
        </p>
      }
    >
      {verified ? (
        <div className="py-2 text-center" role="status" aria-live="polite">
          <span className="mx-auto grid size-14 place-items-center rounded-full bg-tonal text-primary">
            <MailCheck size={27} aria-hidden="true" />
          </span>
          <h1 className="mt-4 text-2xl font-semibold tracking-tight text-on-surface">
            Email berhasil diverifikasi
          </h1>
          <p className="mt-2 text-sm leading-6 text-on-surface-muted">
            Sekarang kamu bisa masuk dan melanjutkan menggunakan Narakarsa.
          </p>
          <Link href="/login" className="mt-6 block">
            <Button size="lg" className="w-full">
              Masuk ke akun <ArrowRight size={17} />
            </Button>
          </Link>
        </div>
      ) : (
        <>
          <header className="mb-6">
            <p className="text-sm font-medium text-primary">Satu langkah lagi</p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight text-on-surface">
              Verifikasi emailmu
            </h1>
            <p className="mt-2 text-sm leading-6 text-on-surface-muted">
              Masukkan kode enam digit yang kami kirim ke alamat emailmu{" "}
              <span className="break-all font-medium text-on-surface">{email}</span>.
            </p>
          </header>

          {deliveryWarning && (
            <p
              role="status"
              className="mb-4 rounded-xl bg-error-container px-4 py-3 text-sm text-on-error-container"
            >
              Email belum terkirim. Periksa alamat email lalu minta kode baru.
            </p>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <fieldset>
              <legend className="mb-2 text-sm font-medium text-on-surface">
                Kode verifikasi
              </legend>
              <div className="flex justify-between gap-2">
                {Array.from({ length: 6 }, (_, index) => (
                  <input
                    key={index}
                    ref={(element) => {
                      inputRefs.current[index] = element;
                    }}
                    aria-label={`Digit ${index + 1}`}
                    autoComplete={index === 0 ? "one-time-code" : "off"}
                    disabled={pending || resending}
                    inputMode="numeric"
                    maxLength={1}
                    value={digits[index]}
                    onChange={(event) => updateDigit(index, event.target.value)}
                    onKeyDown={(event) => handleKeyDown(index, event)}
                    onPaste={handlePaste}
                    className="h-12 w-full max-w-12 rounded-xl border border-outline bg-white text-center text-lg font-semibold text-on-surface outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20"
                  />
                ))}
              </div>
              <p className="mt-2 text-xs text-on-surface-muted">
                Kode berlaku selama 5 menit. Jangan bagikan kode ini kepada siapa pun.
              </p>
            </fieldset>

            <Button
              type="submit"
              disabled={pending || resending || code.length !== 6}
              size="lg"
              className="w-full"
            >
              {pending ? (
                <>
                  <Spinner className="border-white border-t-transparent" />
                  Memverifikasi...
                </>
              ) : (
                <>
                  Verifikasi email <ArrowRight size={17} />
                </>
              )}
            </Button>
          </form>

          <div className="mt-5 text-center text-sm text-on-surface-muted">
            Belum menerima kode?{" "}
            <button
              type="button"
              onClick={handleResend}
              disabled={pending || resending}
              className="font-semibold text-primary underline-offset-4 hover:underline disabled:cursor-not-allowed disabled:opacity-60"
            >
              {resending ? "Mengirim..." : "Kirim ulang"}
            </button>
          </div>
        </>
      )}
    </AuthPageTemplate>
  );
}
