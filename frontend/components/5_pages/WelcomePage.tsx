"use client";

import Link from "next/link";
import {
  ArrowRight,
  CalendarDays,
  Check,
  Search,
  Store,
} from "lucide-react";

const FEATURES = [
  {
    icon: Search,
    title: "Temukan inspirasi",
    description: "Jelajahi berbagai ide untuk membantu memulai rencana acaramu.",
  },
  {
    icon: Store,
    title: "Kenali layanan vendor",
    description: "Lihat pilihan layanan dan temukan yang sesuai dengan kebutuhanmu.",
  },
  {
    icon: CalendarDays,
    title: "Siapkan acara dengan teratur",
    description: "Kumpulkan kebutuhan acara dan lanjutkan persiapan dari satu tempat.",
  },
];

const STEPS = [
  "Ceritakan acara yang ingin kamu siapkan.",
  "Jelajahi layanan dan inspirasi yang tersedia.",
  "Pilih kebutuhan yang paling sesuai untukmu.",
];

const primaryLinkClass =
  "inline-flex h-11 items-center justify-center gap-2 rounded-full bg-primary px-6 text-sm font-medium text-white shadow-xs transition hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2";
const secondaryLinkClass =
  "inline-flex h-11 items-center justify-center rounded-full border border-outline-strong/40 bg-white px-6 text-sm font-medium text-primary transition hover:bg-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2";

export function WelcomePage() {
  return (
    <div className="mx-auto w-full max-w-7xl space-y-14 py-5 sm:space-y-20 sm:py-8">
      <section className="grid items-center gap-10 overflow-hidden rounded-3xl bg-gradient-to-br from-[#eef4ff] via-[#f7f9ff] to-[#f4f0ff] px-5 py-10 sm:px-9 sm:py-14 lg:grid-cols-[minmax(0,1.1fr)_minmax(360px,0.9fr)] lg:px-14 lg:py-16">
        <div className="max-w-2xl">
          <p className="inline-flex items-center gap-2 rounded-full bg-white/80 px-3 py-1.5 text-xs font-semibold text-primary shadow-sm">
            <CalendarDays className="size-4" aria-hidden="true" />
            Ada acara? Narakarsa aja!
          </p>
          <h1 className="mt-5 text-3xl font-semibold leading-tight tracking-tight text-on-surface sm:text-4xl lg:text-5xl">
            Rencanakan momen spesial dengan lebih mudah.
          </h1>
          <p className="mt-4 max-w-xl text-base leading-7 text-on-surface-muted sm:text-lg">
            Temukan inspirasi, jelajahi layanan, dan siapkan kebutuhan acaramu
            bersama Narakarsa.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link href="/register" className={primaryLinkClass}>
              Buat akun
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
            <Link href="/login" className={secondaryLinkClass}>
              Masuk
            </Link>
          </div>
        </div>

        <div
          className="mx-auto w-full max-w-md rounded-3xl border border-white/80 bg-white/90 p-5 shadow-xl shadow-primary/10 sm:p-6"
          aria-label="Contoh ringkasan rencana acara"
        >
          <div className="flex items-center gap-3">
            <span className="grid size-11 place-items-center rounded-2xl bg-tonal text-on-tonal">
              <CalendarDays className="size-5" aria-hidden="true" />
            </span>
            <div>
              <p className="text-sm font-semibold text-on-surface">Rencana acaramu</p>
              <p className="text-xs text-on-surface-muted">Mulai dari hal yang penting</p>
            </div>
          </div>
          <div className="mt-5 space-y-3">
            {["Tentukan kebutuhan acara", "Cari layanan yang cocok", "Simpan inspirasi pilihan"].map(
              (item) => (
                <div
                  key={item}
                  className="flex items-center gap-3 rounded-2xl bg-surface px-3 py-3"
                >
                  <span className="grid size-8 shrink-0 place-items-center rounded-full bg-white text-primary">
                    <Check className="size-4" aria-hidden="true" />
                  </span>
                  <span className="text-sm font-medium text-on-surface">{item}</span>
                </div>
              ),
            )}
          </div>
          <p className="mt-4 text-xs text-on-surface-muted">
            Contoh tampilan — isi dan detail dapat disesuaikan.
          </p>
        </div>
      </section>

      <section id="fitur" className="scroll-mt-24 space-y-6">
        <div className="max-w-2xl">
          <p className="text-sm font-semibold text-primary">Kenalan dengan Narakarsa</p>
          <h2 className="mt-2 text-2xl font-semibold tracking-tight text-on-surface sm:text-3xl">
            Satu tempat untuk memulai persiapan acara.
          </h2>
          <p className="mt-3 text-sm leading-6 text-on-surface-muted sm:text-base">
            Pilih bagian yang kamu perlukan. Informasi ini masih bisa kamu ubah
            nanti sesuai kebutuhan Narakarsa.
          </p>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          {FEATURES.map(({ icon: Icon, title, description }) => (
            <article
              key={title}
              className="rounded-3xl border border-outline bg-white p-5 shadow-sm sm:p-6"
            >
              <span className="grid size-11 place-items-center rounded-2xl bg-tonal text-on-tonal">
                <Icon className="size-5" aria-hidden="true" />
              </span>
              <h3 className="mt-4 text-base font-semibold text-on-surface">{title}</h3>
              <p className="mt-2 text-sm leading-6 text-on-surface-muted">{description}</p>
            </article>
          ))}
        </div>
      </section>

      <section
        id="cara-kerja"
        className="scroll-mt-24 rounded-3xl border border-outline bg-white px-5 py-8 sm:px-9 sm:py-10"
      >
        <div className="max-w-2xl">
          <p className="text-sm font-semibold text-primary">Mulai dengan sederhana</p>
          <h2 className="mt-2 text-2xl font-semibold tracking-tight text-on-surface sm:text-3xl">
            Tiga langkah untuk mulai menjelajah.
          </h2>
        </div>
        <ol className="mt-6 grid gap-4 md:grid-cols-3">
          {STEPS.map((step, index) => (
            <li key={step} className="flex items-start gap-3">
              <span className="grid size-8 shrink-0 place-items-center rounded-full bg-tonal text-sm font-semibold text-on-tonal">
                {index + 1}
              </span>
              <p className="pt-1 text-sm leading-6 text-on-surface-muted">{step}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="flex flex-col items-start justify-between gap-5 rounded-3xl bg-primary px-5 py-8 text-white sm:flex-row sm:items-center sm:px-9 sm:py-10">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight">
            Siap memulai rencana acaramu?
          </h2>
          <p className="mt-2 max-w-xl text-sm leading-6 text-white/85">
            Buat akun atau masuk untuk melanjutkan perjalananmu bersama Narakarsa.
          </p>
        </div>
        <div className="flex w-full shrink-0 flex-col gap-2 sm:w-auto sm:flex-row">
          <Link
            href="/register"
            className="inline-flex h-10 items-center justify-center gap-2 rounded-full bg-white px-5 text-sm font-semibold text-primary transition hover:bg-white/90"
          >
            Daftar
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
          <Link
            href="/login"
            className="inline-flex h-10 items-center justify-center rounded-full border border-white/50 px-5 text-sm font-medium text-white transition hover:bg-white/10"
          >
            Masuk
          </Link>
        </div>
      </section>
    </div>
  );
}
