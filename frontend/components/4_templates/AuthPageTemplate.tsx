import Link from "next/link";
import type { ReactNode } from "react";
import { CalendarDays } from "lucide-react";
import { ScrollArea } from "@/components/1_atoms";
import { PageTransition } from "./PageTransition";

interface AuthPageTemplateProps {
  children: ReactNode;
  footer?: ReactNode;
  size?: "default" | "wide";
}

export function AuthPageTemplate({
  children,
  footer,
  size = "default",
}: AuthPageTemplateProps) {
  return (
    <PageTransition>
      <ScrollArea className="h-dvh bg-background">
        <div className="relative isolate min-h-dvh overflow-hidden bg-white">
          <svg
            aria-hidden="true"
            className="pointer-events-none fixed inset-x-0 bottom-0 top-[42dvh] z-0 h-[58dvh] w-full"
            viewBox="0 0 1440 600"
            preserveAspectRatio="none"
          >
            <defs>
              <linearGradient id="narakarsa-auth-wave" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#0b57d0" stopOpacity="1" />
                <stop offset="48%" stopColor="#0b57d0" stopOpacity="0.78" />
                <stop offset="100%" stopColor="#0b57d0" stopOpacity="0.18" />
              </linearGradient>
            </defs>
            <path
              fill="url(#narakarsa-auth-wave)"
              d="M0 170 170 55 410 180 475 105 620 220 800 95 965 145 1110 70 1275 205 1440 55V600H0Z"
            />
          </svg>

          <header className="relative z-10 mx-auto flex w-full max-w-7xl px-4 pt-5 sm:px-6 sm:pt-7 lg:px-8">
            <Link href="/" className="inline-flex items-center gap-2.5 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
              <span className="flex size-9 items-center justify-center rounded-full bg-tonal text-on-tonal">
                <CalendarDays size={19} aria-hidden="true" />
              </span>
              <span>
                <span className="block text-base font-semibold tracking-tight text-on-surface">
                  Narakarsa
                </span>
                <span className="block text-xs text-on-surface-muted">
                  Ada acara? Narakarsa aja!
                </span>
              </span>
            </Link>
          </header>

          <main className="relative z-10 mx-auto flex min-h-[calc(100dvh-5rem)] w-full max-w-7xl items-center justify-center px-4 py-8 sm:min-h-[calc(100dvh-6rem)] sm:px-6">
            <section
              className={`w-full rounded-3xl border border-outline bg-white p-6 shadow-xl sm:p-8 ${
                size === "wide" ? "max-w-2xl" : "max-w-md"
              }`}
            >
              <div>{children}</div>

              {footer && (
                <footer className="mt-6 text-center text-sm text-on-surface-muted">
                  {footer}
                </footer>
              )}
            </section>
          </main>
        </div>
      </ScrollArea>
    </PageTransition>
  );
}
