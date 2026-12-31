import { Suspense } from "react";
import type { ReactNode } from "react";
import { MainPageTemplate } from "@/components/4_templates";

export default function MainLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense
      fallback={
        <main className="min-h-dvh bg-white p-6 text-sm text-on-surface-muted" role="status">
          Memuat halaman...
        </main>
      }
    >
      <MainPageTemplate>{children}</MainPageTemplate>
    </Suspense>
  );
}
