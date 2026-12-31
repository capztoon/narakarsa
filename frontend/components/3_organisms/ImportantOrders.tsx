"use client";

import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { Badge } from "../1_atoms";
import { Carousel, EmptyState, OrderCard } from "../2_molecules";

export interface OrderItem {
  id: string;
  title: string;
  orderTime: string;
  username: string;
  metaLabel: string;
  status: string;
  statusVariant?: "tonal" | "blue" | "success" | "warning" | "danger";
  isPinned?: boolean;
}

export function ImportantOrders({
  orders,
  query = "",
  isLoading = false,
  error = "",
}: {
  orders: OrderItem[];
  query?: string;
  isLoading?: boolean;
  error?: string;
}) {
  return (
    <div className="w-full min-w-0 max-w-full overflow-hidden px-0 lg:border-l lg:border-outline lg:pl-5">
      <div>
        <div className="mb-5 flex items-center justify-between gap-3">
          <h2 className="text-lg font-semibold tracking-tight text-on-surface">Pesanan penting</h2>
          <div className="flex items-center gap-2">
            <Badge variant="tonal">{orders.length}</Badge>
          </div>
        </div>

        {isLoading ? (
          <p className="py-8 text-center text-sm text-on-surface-muted" role="status">
            Memuat pesanan...
          </p>
        ) : error ? (
          <EmptyState title="Pesanan belum dapat dimuat" description={error} />
        ) : orders.length === 0 ? (
          <EmptyState
            title={query.trim() ? "Pesanan tidak ditemukan" : "Belum ada pesanan penting"}
            description={
              query.trim()
                ? "Coba kata kunci lain untuk mencari pesanan."
                : "Pesanan yang kamu pin atau mendekati tenggat akan muncul di sini."
            }
          />
        ) : (
          <Carousel
            orientation="responsive"
            displayMode="fit"
            mobileDisplayMode="single"
            totalDots={orders.length}
            ariaLabel="Daftar pesanan penting"
            itemLabel="pesanan"
            fitViewportBottomInset={96}
            fitPageCount={1}
            arrowInset={5}
            contentInset={16}
            viewportClassName="overscroll-contain pb-2"
          >
            {orders.map((order) => (
              <div
                key={order.id}
                className="w-full shrink-0 snap-start"
              >
                <OrderCard {...order} />
              </div>
            ))}
          </Carousel>
        )}
      </div>

      <div className="mt-4 flex justify-center">
        <Link
          className="inline-flex items-center gap-1 rounded-full px-3 py-2 text-sm font-medium text-primary transition hover:bg-primary/8"
          href="/orders"
        >
          Lihat semua pesanan <ChevronRight className="h-4 w-4" />
        </Link>
      </div>
    </div>
  );
}