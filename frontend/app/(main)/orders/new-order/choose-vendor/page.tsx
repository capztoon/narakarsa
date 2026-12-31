"use client";

import { useEffect, useState } from "react";
import { LoaderCircle, MapPin, MapPinned, Star } from "lucide-react";
import { useRouter } from "next/navigation";
import { Avatar, Button } from "@/components/1_atoms";
import { AddressMapPicker } from "@/components/2_molecules/AddressMapPicker";
import { OrderStepFrame } from "@/components/4_templates/OrderStepFrame";
import { useGlobalSearch } from "@/components/4_templates/GlobalSearchContext";
import { useOrderDraft } from "@/components/4_templates/OrderDraftContext";
import type { AddressMapSelection } from "@/components/2_molecules/AddressMapPicker";
import { getVendors } from "@/services/order.service";
import type { OrderVendor } from "@/lib/order-workflow";

export default function ChooseVendorPage() {
  const router = useRouter();
  const { draft, setDraft, isRestored } = useOrderDraft();
  const { query } = useGlobalSearch();
  const [vendorState, setVendorState] = useState<{
    requestKey: string | null;
    vendors: OrderVendor[];
    error: string;
    isLoading: boolean;
  }>({ requestKey: null, vendors: [], error: "", isLoading: true });
  const [isMapOpen, setIsMapOpen] = useState(false);
  const searchQuery = query.trim();
  const city = draft.location?.city ?? "";
  const eventTypeId = draft.eventType?.id ?? "";
  const requestKey = JSON.stringify([eventTypeId, searchQuery, city]);
  const isCurrentRequest = vendorState.requestKey === requestKey;
  const vendors = isCurrentRequest ? vendorState.vendors : [];
  const error = isCurrentRequest ? vendorState.error : "";
  const isLoading = !isCurrentRequest || vendorState.isLoading;

  useEffect(() => {
    if (!isRestored) return;
    if (!eventTypeId) {
      router.replace("/orders/new-order/event-type");
      return;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      getVendors(
        {
          eventTypeId,
          search: searchQuery,
          city,
        },
        controller.signal,
      )
        .then((loadedVendors) => {
          if (!controller.signal.aborted) {
            setVendorState({
              requestKey,
              vendors: loadedVendors,
              error: "",
              isLoading: false,
            });
          }
        })
        .catch((loadError: unknown) => {
          if (loadError instanceof Error && loadError.name === "AbortError") return;
          if (!controller.signal.aborted) {
            setVendorState({
              requestKey,
              vendors: [],
              error: loadError instanceof Error ? loadError.message : "Vendor gagal dimuat.",
              isLoading: false,
            });
          }
        });
    }, 250);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [city, eventTypeId, isRestored, requestKey, router, searchQuery]);

  function chooseVendor(vendor: OrderVendor) {
    setDraft((current) => ({
      ...current,
      selectedVendor: { id: vendor.id, name: vendor.name },
      selectedCatalog: null,
      currentFormData: {},
    }));
    router.push("/orders/new-order/choose-catalog");
  }

  function chooseLocation(location: AddressMapSelection) {
    setDraft((current) => ({ ...current, location }));
    setIsMapOpen(false);
  }

  const hasVendorFilters = Boolean(searchQuery || city);

  return (
    <OrderStepFrame
      step={2}
      title="Pilih vendor"
      subtitle={`Cari vendor untuk ${draft.eventType?.name ?? "acaramu"}.`}
      fallbackHref={
        draft.items.length > 0
          ? "/orders/new-order/checkout"
          : "/orders/new-order/event-type"
      }
    >
      <section className="space-y-4" aria-label="Daftar vendor">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-outline bg-white p-4">
          <div className="min-w-0">
            <p className="text-sm font-medium text-on-surface">Area pencarian</p>
            <p className="mt-1 truncate text-xs text-on-surface-muted">
              {draft.location?.city || "Semua area"}
              {draft.location?.city && ` · ${draft.location.fullAddress}`}
            </p>
          </div>
          <Button
            type="button"
            variant="outlined"
            size="sm"
            className="w-full sm:w-auto"
            onClick={() => setIsMapOpen(true)}
          >
            <MapPinned size={16} aria-hidden="true" />
            Pilih area di peta
          </Button>
          {draft.location && (
            <button
              type="button"
              className="text-xs font-medium text-primary underline-offset-4 hover:underline"
              onClick={() => setDraft((current) => ({ ...current, location: null }))}
            >
              Hapus area
            </button>
          )}
        </div>

        {isLoading ? (
          <div
            className="flex min-h-40 items-center justify-center gap-2 text-sm text-on-surface-muted"
            role="status"
          >
            <LoaderCircle className="size-5 animate-spin" aria-hidden="true" />
            Memuat daftar vendor...
          </div>
        ) : error ? (
          <div className="rounded-2xl border border-danger/20 bg-danger/5 p-5 text-sm text-danger" role="alert">
            {error}
          </div>
        ) : vendors.length === 0 ? (
          <div className="rounded-2xl border border-outline bg-white p-8 text-center">
            <MapPin className="mx-auto size-8 text-on-surface-muted" aria-hidden="true" />
            <h2 className="mt-3 font-semibold text-on-surface">
              {hasVendorFilters ? "Vendor belum ditemukan" : "Vendor belum tersedia"}
            </h2>
            <p className="mt-1 text-sm text-on-surface-muted">
              {hasVendorFilters
                ? "Belum ada vendor yang cocok. Coba kata kunci atau area pencarian lain."
                : "Belum ada vendor yang terdaftar untuk jenis acara ini. Coba lagi nanti atau pilih jenis acara lain."}
            </p>
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {vendors.map((vendor) => (
              <article
                key={vendor.id}
                className="flex min-w-0 flex-col rounded-3xl border border-outline bg-white p-4 transition hover:border-primary/40"
              >
                <div className="flex items-center gap-3">
                  <Avatar src={vendor.logoUrl} name={vendor.name} size="lg" />
                  <div className="min-w-0 flex-1">
                    <h2 className="truncate font-semibold text-on-surface">{vendor.name}</h2>
                    <p className="mt-1 flex items-center gap-1 text-xs text-on-surface-muted">
                      <MapPin size={13} aria-hidden="true" />
                      {vendor.city || "Lokasi belum tersedia"}
                    </p>
                  </div>
                  <span className="flex shrink-0 items-center gap-1 text-xs text-on-surface-muted">
                    <Star size={14} className="fill-amber-400 text-amber-400" aria-hidden="true" />
                    {vendor.rating}
                  </span>
                </div>
                <p className="mt-4 line-clamp-2 min-h-10 break-words text-sm text-on-surface-muted">
                  {vendor.description || vendor.address || "Lihat katalog layanan vendor ini."}
                </p>
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                  <span className="min-w-0 text-xs text-on-surface-muted">
                    {vendor.catalogCount} katalog tersedia
                  </span>
                  <Button type="button" size="sm" className="ml-auto shrink-0" onClick={() => chooseVendor(vendor)}>
                    Pilih vendor
                  </Button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {isMapOpen && (
        <AddressMapPicker
          initialLocation={
            draft.location
              ? {
                  latitude: draft.location.latitude,
                  longitude: draft.location.longitude,
                }
              : null
          }
          onClose={() => setIsMapOpen(false)}
          onSelect={chooseLocation}
        />
      )}
    </OrderStepFrame>
  );
}