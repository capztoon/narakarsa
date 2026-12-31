"use client";

import { useEffect, useState } from "react";
import { ArrowRight, LoaderCircle, Package, Wrench } from "lucide-react";
import { useRouter } from "next/navigation";
import { Avatar, Button } from "@/components/1_atoms";
import { OrderStepFrame } from "@/components/4_templates/OrderStepFrame";
import { useOrderDraft } from "@/components/4_templates/OrderDraftContext";
import { getVendorCatalog } from "@/services/order.service";
import type { OrderCatalog } from "@/lib/order-workflow";

const rupiah = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0,
});

export default function ChooseCatalogPage() {
  const router = useRouter();
  const { draft, setDraft, isRestored } = useOrderDraft();
  const [catalog, setCatalog] = useState<OrderCatalog[]>([]);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!isRestored) return;
    if (!draft.eventType) {
      router.replace("/orders/new-order/event-type");
      return;
    }
    if (!draft.selectedVendor) {
      router.replace("/orders/new-order/choose-vendor");
      return;
    }

    const controller = new AbortController();
    getVendorCatalog(draft.selectedVendor.id, draft.eventType.id, controller.signal)
      .then((response) => setCatalog(response.catalog))
      .catch((loadError: unknown) => {
        if (loadError instanceof Error && loadError.name === "AbortError") return;
        setError(loadError instanceof Error ? loadError.message : "Katalog gagal dimuat.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsLoading(false);
      });
    return () => controller.abort();
  }, [draft.eventType, draft.selectedVendor, isRestored, router]);

  function chooseCatalog(item: OrderCatalog) {
    setDraft((current) => ({ ...current, selectedCatalog: item, currentFormData: {} }));
    router.push("/orders/new-order/event-details");
  }

  return (
    <OrderStepFrame
      step={3}
      title="Pilih katalog"
      subtitle={`Pilih produk atau jasa dari ${draft.selectedVendor?.name ?? "vendor"}.`}
      fallbackHref="/orders/new-order/choose-vendor"
    >
      {isLoading ? (
        <div className="flex min-h-40 items-center justify-center gap-2 text-sm text-on-surface-muted">
          <LoaderCircle className="size-5 animate-spin" aria-hidden="true" />
          Memuat katalog...
        </div>
      ) : error ? (
        <p role="alert" className="rounded-2xl border border-danger/20 bg-danger/5 p-5 text-sm text-danger">
          {error}
        </p>
      ) : catalog.length === 0 ? (
        <div className="rounded-2xl border border-outline bg-white p-8 text-center">
          <p className="font-semibold text-on-surface">Belum ada katalog untuk acara ini</p>
          <p className="mt-1 text-sm text-on-surface-muted">
            Pilih vendor lain atau kembali lagi nanti.
          </p>
          <Button
            type="button"
            variant="outlined"
            className="mt-4"
            onClick={() => router.push("/orders/new-order/choose-vendor")}
          >
            Cari vendor lain
          </Button>
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {catalog.map((item) => {
            const isProduct = item.itemType === "PRODUCT";
            return (
              <article key={item.id} className="min-w-0 overflow-hidden rounded-3xl border border-outline bg-white">
                {item.imageUrl ? (
                  <Avatar src={item.imageUrl} name={item.name} size="lg" className="m-4 rounded-2xl" />
                ) : (
                  <div className="m-4 flex size-16 items-center justify-center rounded-2xl bg-tonal text-primary">
                    {isProduct ? <Package size={26} aria-hidden="true" /> : <Wrench size={26} aria-hidden="true" />}
                  </div>
                )}
                <div className="space-y-3 px-4 pb-4">
                  <div>
                    <p className="text-xs font-medium text-primary">{item.category}</p>
                    <h2 className="mt-1 break-words font-semibold text-on-surface">{item.name}</h2>
                    <p className="mt-1 min-h-10 break-words text-sm text-on-surface-muted">
                      {item.description || (isProduct ? "Produk untuk melengkapi acaramu." : "Jasa untuk membantu acaramu.")}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-end justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-semibold text-on-surface">
                        {rupiah.format(Number(item.basePrice))}
                      </p>
                      <p className="text-xs text-on-surface-muted">
                        {item.priceType === "PER_PERSON"
                          ? "per orang"
                          : item.priceType === "PER_UNIT"
                            ? "per unit"
                            : "per paket"}
                      </p>
                    </div>
                    <Button type="button" size="sm" className="ml-auto shrink-0" onClick={() => chooseCatalog(item)}>
                      Pilih <ArrowRight size={15} aria-hidden="true" />
                    </Button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </OrderStepFrame>
  );
}