"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { CalendarClock, LoaderCircle, PackageCheck, Plus, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { Button, Input, Textarea } from "@/components/1_atoms";
import { useGlobalSearch } from "@/components/4_templates/GlobalSearchContext";
import { OrderStepFrame } from "@/components/4_templates/OrderStepFrame";
import { useOrderDraft } from "@/components/4_templates/OrderDraftContext";
import { createCheckout, getPaymentMethods } from "@/services/order.service";
import type { OrderDraftItem, PaymentMethod } from "@/lib/order-workflow";

const rupiah = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0,
});

function localDateTimeValue(value: string) {
  if (!value) return "";
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return "";
  const localDate = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return localDate.toISOString().slice(0, 16);
}

function updateItem(
  items: OrderDraftItem[],
  itemId: string,
  update: (item: OrderDraftItem) => OrderDraftItem,
) {
  return items.map((item) => (item.id === itemId ? update(item) : item));
}

export default function CheckoutPage() {
  const router = useRouter();
  const { draft, setDraft, resetDraft, isRestored } = useOrderDraft();
  const { setQuery } = useGlobalSearch();
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [createdOrders, setCreatedOrders] = useState<
    { id: string; orderNumber: string; totalPrice: string; catalogName: string }[] | null
  >(null);

  useEffect(() => {
    if (!isRestored) return;
    if (createdOrders) return;
    if (!draft.eventType) {
      router.replace("/orders/new-order/event-type");
      return;
    }
    if (draft.items.length === 0) {
      router.replace("/orders/new-order/choose-vendor");
      return;
    }

    const controller = new AbortController();
    getPaymentMethods(controller.signal)
      .then((methods) => {
        setPaymentMethods(methods);
      })
      .catch((loadError: unknown) => {
        if (loadError instanceof Error && loadError.name === "AbortError") return;
        setError(loadError instanceof Error ? loadError.message : "Metode pembayaran gagal dimuat.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsLoading(false);
      });
    return () => controller.abort();
  }, [createdOrders, draft.eventType, draft.items.length, isRestored, router, setDraft]);

  const total = useMemo(
    () =>
      draft.items.reduce(
        (sum, item) => sum + Number(item.catalog.basePrice) * item.quantity,
        0,
      ),
    [draft.items],
  );

  function setItemFulfillment(itemId: string, fulfillment: OrderDraftItem["fulfillment"]) {
    setDraft((current) => ({
      ...current,
      items: updateItem(current.items, itemId, (item) => ({ ...item, fulfillment })),
    }));
  }

  function handleRemoveItem(itemId: string) {
    setDraft((current) => ({
      ...current,
      items: current.items.filter((item) => item.id !== itemId),
    }));
  }

  async function handleCheckout(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (!draft.paymentMethodId) {
      setError("Pilih metode pembayaran sebelum melanjutkan.");
      return;
    }
    if (
      draft.items.some((item) =>
        item.catalog.itemType === "PRODUCT"
          ? item.fulfillment?.mode !== "DELIVERY" &&
            item.fulfillment?.mode !== "PICKUP"
          : item.fulfillment?.mode !== "APPOINTMENT" ||
            !item.fulfillment.appointmentAt,
      )
    ) {
      setError("Lengkapi pilihan pengiriman atau jadwal janji temu untuk setiap katalog.");
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await createCheckout(draft);
      setCreatedOrders(result.orders);
      resetDraft();
    } catch (checkoutError) {
      setError(
        checkoutError instanceof Error
          ? checkoutError.message
          : "Checkout gagal. Coba lagi.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  if (!isRestored || isLoading) {
    return (
      <OrderStepFrame
        step={5}
        title="Checkout"
        subtitle="Periksa kembali pilihanmu sebelum membuat pesanan."
        fallbackHref="/orders"
      >
        <div className="flex min-h-40 items-center justify-center gap-2 text-sm text-on-surface-muted">
          <LoaderCircle className="size-5 animate-spin" aria-hidden="true" />
          Memuat checkout...
        </div>
      </OrderStepFrame>
    );
  }

  if (createdOrders) {
    return (
      <OrderStepFrame
        step={5}
        title="Pesanan dibuat"
        subtitle="Pesananmu sudah tercatat dan menunggu konfirmasi vendor."
        fallbackHref="/orders"
      >
        <section className="space-y-5 rounded-3xl border border-outline bg-white p-6 text-center sm:p-8">
          <PackageCheck className="mx-auto size-12 text-primary" aria-hidden="true" />
          <div>
            <h2 className="text-lg font-semibold text-on-surface">Checkout berhasil</h2>
            <p className="mt-1 text-sm text-on-surface-muted">
              Metode pembayaran tersimpan. Pembayaran belum diproses otomatis.
            </p>
          </div>
          <ul className="space-y-2 text-left">
            {createdOrders.map((order) => (
              <li
                key={order.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-surface p-4 text-sm"
              >
                <span className="min-w-0 flex-1">
                  <span className="block break-words font-medium text-on-surface">{order.catalogName}</span>
                  <span className="break-all text-xs text-on-surface-muted">{order.orderNumber}</span>
                </span>
                <span className="shrink-0 font-semibold text-on-surface">
                  {rupiah.format(Number(order.totalPrice))}
                </span>
              </li>
            ))}
          </ul>
          <div className="flex flex-col-reverse justify-center gap-3 sm:flex-row">
            <Button type="button" variant="outlined" className="w-full sm:w-auto" onClick={() => router.push("/orders")}>
              Lihat pesanan
            </Button>
            <Button type="button" className="w-full sm:w-auto" onClick={() => router.push("/orders/new-order/event-type")}>
              Buat pesanan lain
            </Button>
          </div>
        </section>
      </OrderStepFrame>
    );
  }

  return (
    <OrderStepFrame
      step={5}
      title="Checkout"
      subtitle="Atur pengiriman atau janji temu, lalu pilih metode pembayaran."
      fallbackHref="/orders"
    >
      <form onSubmit={handleCheckout} className="min-w-0 space-y-5">
        <section className="min-w-0 space-y-3 rounded-3xl border border-outline bg-white p-4 sm:p-6">
          <div>
            <h2 className="font-semibold text-on-surface">Ringkasan acara</h2>
            <p className="mt-1 text-sm text-on-surface-muted">
              {draft.eventType?.name} · {draft.eventData.eventName}
            </p>
            <p className="break-words text-xs text-on-surface-muted">
              {draft.eventData.eventDate} · {draft.eventData.eventLocation}
            </p>
          </div>
        </section>

        <div className="space-y-4">
          {draft.items.map((item) => {
            const isProduct = item.catalog.itemType === "PRODUCT";
            const fulfillment = item.fulfillment;
            const unitPrice = Number(item.catalog.basePrice);
            return (
              <section
                key={item.id}
                className="min-w-0 space-y-4 rounded-3xl border border-outline bg-white p-4 sm:p-6"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="break-words text-xs text-primary">{item.vendorName}</p>
                    <h2 className="mt-1 break-words font-semibold text-on-surface">{item.catalog.name}</h2>
                    <p className="mt-1 text-sm text-on-surface-muted">
                      {rupiah.format(unitPrice)} · {isProduct ? "Produk" : "Jasa"}
                    </p>
                  </div>
                  <button
                    type="button"
                    aria-label={`Hapus ${item.catalog.name}`}
                    onClick={() => handleRemoveItem(item.id)}
                    className="rounded-full p-2 text-on-surface-muted transition hover:bg-danger/10 hover:text-danger"
                  >
                    <Trash2 size={17} aria-hidden="true" />
                  </button>
                </div>

                <Input
                  id={`quantity-${item.id}`}
                  label={isProduct ? "Jumlah produk" : "Jumlah paket/orang"}
                  type="number"
                  min={item.catalog.minOrder}
                  step={1}
                  value={item.quantity}
                  onChange={(event) => {
                    const quantity = Number(event.target.value);
                    if (!Number.isInteger(quantity) || quantity < item.catalog.minOrder) return;
                    setDraft((current) => ({
                      ...current,
                      items: updateItem(current.items, item.id, (currentItem) => ({
                        ...currentItem,
                        quantity,
                      })),
                    }));
                  }}
                />

                {isProduct ? (
                  <fieldset className="space-y-3">
                    <legend className="text-xs font-medium text-on-surface-muted">
                      Pengiriman produk
                    </legend>
                    <div className="grid gap-2 sm:grid-cols-2">
                      {[
                        { mode: "DELIVERY" as const, label: "Diantar ke lokasi" },
                        { mode: "PICKUP" as const, label: "Ambil sendiri" },
                      ].map((option) => (
                        <label
                          key={option.mode}
                          className="flex cursor-pointer items-center gap-3 rounded-2xl border border-outline p-3 text-sm text-on-surface"
                        >
                          <input
                            type="radio"
                            name={`fulfillment-${item.id}`}
                            checked={fulfillment?.mode === option.mode}
                            onChange={() =>
                              setItemFulfillment(
                                item.id,
                                option.mode === "DELIVERY"
                                  ? {
                                      mode: "DELIVERY",
                                      deliveryAddress: draft.eventData.eventLocation,
                                    }
                                  : { mode: "PICKUP" },
                              )
                            }
                            className="size-4 accent-primary"
                          />
                          {option.label}
                        </label>
                      ))}
                    </div>
                    {fulfillment?.mode === "DELIVERY" && (
                      <Textarea
                        id={`delivery-address-${item.id}`}
                        label="Alamat pengiriman"
                        required
                        value={fulfillment.deliveryAddress}
                        onChange={(event) =>
                          setItemFulfillment(item.id, {
                            mode: "DELIVERY",
                            deliveryAddress: event.target.value,
                          })
                        }
                      />
                    )}
                    <p className="text-xs text-on-surface-muted">
                      Biaya dan detail pengiriman akan dikonfirmasi oleh vendor.
                    </p>
                  </fieldset>
                ) : (
                  <div className="space-y-2">
                    <Input
                      id={`appointment-${item.id}`}
                      label="Waktu janji temu dengan vendor"
                      type="datetime-local"
                      required
                      className="min-w-0"
                      value={
                        fulfillment?.mode === "APPOINTMENT"
                          ? localDateTimeValue(fulfillment.appointmentAt)
                          : ""
                      }
                      onChange={(event) => {
                        const date = new Date(event.target.value);
                        if (!Number.isFinite(date.getTime())) {
                          setItemFulfillment(item.id, null);
                          return;
                        }
                        setItemFulfillment(item.id, {
                          mode: "APPOINTMENT",
                          appointmentAt: date.toISOString(),
                        });
                      }}
                    />
                    <p className="flex items-center gap-1 text-xs text-on-surface-muted">
                      <CalendarClock size={14} aria-hidden="true" />
                      Vendor akan mengonfirmasi ketersediaan jadwal.
                    </p>
                  </div>
                )}
                <p className="border-t border-outline pt-3 text-right text-sm font-semibold text-on-surface">
                  Subtotal {rupiah.format(unitPrice * item.quantity)}
                </p>
              </section>
            );
          })}
        </div>

        <Button
          type="button"
          variant="outlined"
          className="w-full sm:w-auto"
          onClick={() => {
            setQuery("");
            setDraft((current) => ({
              ...current,
              selectedVendor: null,
              selectedCatalog: null,
              currentFormData: {},
            }));
            router.push("/orders/new-order/choose-vendor");
          }}
        >
          <Plus size={16} aria-hidden="true" />
          Tambah vendor lain
        </Button>

        <section className="min-w-0 space-y-3 rounded-3xl border border-outline bg-white p-4 sm:p-6">
          <h2 className="font-semibold text-on-surface">Metode pembayaran</h2>
          {paymentMethods.length === 0 ? (
            <p className="text-sm text-on-surface-muted">
              Belum ada metode pembayaran yang tersedia.
            </p>
          ) : (
            paymentMethods.map((method) => (
              <label
                key={method.id}
                className="flex cursor-pointer items-center gap-3 rounded-2xl border border-outline p-4 text-sm text-on-surface"
              >
                <input
                  type="radio"
                  name="paymentMethod"
                  value={method.id}
                  checked={draft.paymentMethodId === method.id}
                  onChange={() =>
                    setDraft((current) => ({ ...current, paymentMethodId: method.id }))
                  }
                  className="size-4 accent-primary"
                />
                <span className="min-w-0 break-words">{method.name}</span>
              </label>
            ))
          )}
          <p className="text-xs leading-5 text-on-surface-muted">
            Pembayaran belum diproses otomatis. Pesanan akan menunggu konfirmasi dari vendor.
          </p>
        </section>

        <section className="flex flex-col gap-3 rounded-3xl bg-tonal p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <div className="min-w-0">
            <p className="text-xs text-on-tonal/80">Total sementara</p>
            <p className="mt-1 text-lg font-semibold text-on-tonal">{rupiah.format(total)}</p>
          </div>
          <Button
            type="submit"
            className="w-full sm:w-auto"
            disabled={isSubmitting || paymentMethods.length === 0}
          >
            {isSubmitting ? (
              <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
            ) : null}
            Buat pesanan
          </Button>
        </section>
        {error && (
          <p role="alert" className="rounded-2xl bg-danger/10 px-4 py-3 text-sm text-danger">
            {error}
          </p>
        )}
      </form>
    </OrderStepFrame>
  );
}