"use client";

import { useEffect, useState } from "react";
import { CalendarHeart, LoaderCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/1_atoms";
import { useGlobalSearch } from "@/components/4_templates/GlobalSearchContext";
import { OrderStepFrame } from "@/components/4_templates/OrderStepFrame";
import { useOrderDraft } from "@/components/4_templates/OrderDraftContext";
import { getEventTypes } from "@/services/order.service";
import { INITIAL_ORDER_DRAFT, type EventType } from "@/lib/order-workflow";

export default function ChooseEventTypePage() {
  const router = useRouter();
  const { setQuery } = useGlobalSearch();
  const { setDraft, isRestored } = useOrderDraft();
  const [eventTypes, setEventTypes] = useState<EventType[]>([]);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    if (!isRestored) return;
    const controller = new AbortController();
    getEventTypes(controller.signal)
      .then(setEventTypes)
      .catch((loadError: unknown) => {
        if (loadError instanceof Error && loadError.name === "AbortError") return;
        setError(loadError instanceof Error ? loadError.message : "Jenis acara gagal dimuat.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsLoading(false);
      });
    return () => controller.abort();
  }, [isRestored, retry]);

  function chooseEventType(eventType: EventType) {
    setQuery("");
    setDraft({ ...INITIAL_ORDER_DRAFT, eventType });
    router.push("/orders/new-order/choose-vendor");
  }

  return (
    <OrderStepFrame
      step={1}
      title="Pilih jenis acara"
      subtitle="Mulai pesanan dengan memilih acara yang sedang kamu rencanakan."
      fallbackHref="/orders"
    >
      {isLoading ? (
        <div className="flex min-h-40 items-center justify-center gap-2 text-sm text-on-surface-muted">
          <LoaderCircle className="size-5 animate-spin" aria-hidden="true" />
          Memuat jenis acara...
        </div>
      ) : error ? (
        <div className="rounded-2xl border border-danger/20 bg-danger/5 p-5 text-sm">
          <p role="alert" className="text-danger">{error}</p>
          <Button
            type="button"
            variant="outlined"
            className="mt-4"
            onClick={() => {
              setIsLoading(true);
              setError("");
              setRetry((value) => value + 1);
            }}
          >
            Coba lagi
          </Button>
        </div>
      ) : eventTypes.length === 0 ? (
        <p className="rounded-2xl border border-outline bg-white p-6 text-center text-sm text-on-surface-muted">
          Jenis acara belum tersedia. Coba lagi nanti.
        </p>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {eventTypes.map((eventType) => (
            <button
              key={eventType.id}
              type="button"
              onClick={() => chooseEventType(eventType)}
              className="group flex min-h-28 items-start gap-4 rounded-3xl border border-outline bg-white p-5 text-left transition hover:border-primary/50 hover:bg-primary/5 focus-visible:outline-2 focus-visible:outline-primary"
            >
              <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-tonal text-primary">
                <CalendarHeart size={21} aria-hidden="true" />
              </span>
              <span className="min-w-0">
                <span className="block font-semibold text-on-surface">{eventType.name}</span>
                <span className="mt-1 block text-sm leading-5 text-on-surface-muted">
                  {eventType.description || "Jelajahi layanan yang cocok untuk acaramu."}
                </span>
              </span>
            </button>
          ))}
        </div>
      )}
    </OrderStepFrame>
  );
}