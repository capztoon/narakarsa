"use client";

import { useEffect, useMemo, useState } from "react";
import { LoaderCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import { EmptyState } from "@/components/2_molecules";
import { CreateFab, OrdersBoard } from "@/components/3_organisms";
import { useGlobalSearch } from "@/components/4_templates/GlobalSearchContext";
import type { BoardOrder } from "@/lib/order-types";
import { getMyOrders } from "@/services/order.service";

export function OrdersPage() {
  const router = useRouter();
  const { query, setQuery } = useGlobalSearch();
  const [orders, setOrders] = useState<BoardOrder[]>([]);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    getMyOrders(controller.signal)
      .then(setOrders)
      .catch((loadError: unknown) => {
        if (loadError instanceof Error && loadError.name === "AbortError") return;
        setError(loadError instanceof Error ? loadError.message : "Pesanan gagal dimuat.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsLoading(false);
      });
    return () => controller.abort();
  }, [retry]);

  const visibleOrders = useMemo(() => {
    const term = query.trim().toLocaleLowerCase("id");
    if (!term) return orders;
    return orders.filter((order) =>
      [
        order.id,
        order.eventName,
        order.serviceName,
        order.otherParty,
        order.date,
        order.location,
        order.deliveryMethod,
        order.paymentMethod,
      ]
        .join(" ")
        .toLocaleLowerCase("id")
        .includes(term),
    );
  }, [orders, query]);

  return (
    <div>
      <h1 className="mb-4 text-xl font-semibold text-on-surface">Pesanan saya</h1>

      {isLoading ? (
        <div className="flex min-h-40 items-center justify-center gap-2 text-sm text-on-surface-muted">
          <LoaderCircle className="size-5 animate-spin" aria-hidden="true" />
          Memuat pesanan...
        </div>
      ) : error ? (
        <div className="rounded-2xl border border-danger/20 bg-danger/5 p-5">
          <p role="alert" className="text-sm text-danger">{error}</p>
          <button
            type="button"
            onClick={() => {
              setIsLoading(true);
              setError("");
              setRetry((value) => value + 1);
            }}
            className="mt-3 text-sm font-medium text-primary underline-offset-4 hover:underline"
          >
            Coba lagi
          </button>
        </div>
      ) : visibleOrders.length > 0 ? (
        <OrdersBoard orders={visibleOrders} view="myOrders" />
      ) : (
        <EmptyState
          title={query ? "Pesanan tidak ditemukan" : "Belum ada pesanan"}
          description={
            query
              ? "Coba kata kunci lain untuk mencari pesanan."
              : "Pesanan yang kamu buat akan muncul di sini."
          }
          actionLabel={query ? "Hapus pencarian" : "Buat pesanan"}
          onAction={() => {
            if (query) setQuery("");
            else router.push("/orders/new-order/event-type");
          }}
        />
      )}

      <CreateFab label="Order" />
    </div>
  );
}
