import Link from "next/link";
import { ArrowRight, CalendarDays } from "lucide-react";

export function WelcomeNavbar() {
  return (
    <header className="sticky top-0 z-40 border-b border-outline bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:h-[4.5rem] sm:px-6 lg:px-8">
        <Link href="/" className="flex min-w-0 items-center gap-2.5 rounded-xl">
          <span className="grid size-9 shrink-0 place-items-center rounded-full bg-tonal text-on-tonal">
            <CalendarDays className="size-5" aria-hidden="true" />
          </span>
          <span className="min-w-0">
            <span className="block text-base font-semibold tracking-tight text-on-surface">
              Narakarsa
            </span>
            <span className="hidden truncate text-xs text-on-surface-muted sm:block">
              Ada acara? Narakarsa aja!
            </span>
          </span>
        </Link>

        <nav className="hidden items-center gap-2 md:flex" aria-label="Navigasi utama">
          <Link
            href="/#fitur"
            className="rounded-full px-4 py-2 text-sm font-medium text-on-surface-muted transition hover:bg-surface"
          >
            Fitur
          </Link>
          <Link
            href="/#cara-kerja"
            className="rounded-full px-4 py-2 text-sm font-medium text-on-surface-muted transition hover:bg-surface"
          >
            Cara kerja
          </Link>
        </nav>

        <div className="flex shrink-0 items-center gap-2">
          <Link
            href="/login"
            className="inline-flex h-9 items-center rounded-full px-3 text-sm font-medium text-primary transition hover:bg-primary/8 sm:px-4"
          >
            Masuk
          </Link>
          <Link
            href="/register"
            className="inline-flex h-9 items-center gap-1.5 rounded-full bg-primary px-4 text-sm font-medium text-white shadow-xs transition hover:bg-primary-hover"
          >
            Daftar
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </header>
  );
}
