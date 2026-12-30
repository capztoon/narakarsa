import { ActivityPage } from "@/components/5_pages/ActivityPage";
import { Suspense } from "react";

export default function InboxPage() {
  return (
    <Suspense
      fallback={
        <p className="py-6 text-center text-sm text-on-surface-muted" role="status">
          Memuat daftar inbox...
        </p>
      }
    >
      <ActivityPage kind="inbox" />
    </Suspense>
  );
}
