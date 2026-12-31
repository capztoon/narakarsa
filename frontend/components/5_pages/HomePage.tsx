"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Badge } from "@/components/1_atoms";
import { EmptyState } from "@/components/2_molecules";
import {
  CreateFab,
  ImportantOrders,
  NewsPromo,
  PopularPosts,
  QuickAccessTools,
} from "@/components/3_organisms";
import { useGlobalSearch } from "@/components/4_templates/GlobalSearchContext";
import { useSession } from "@/components/4_templates/SessionContext";
import { ORDER_STATUS_LABELS, type BoardOrder } from "@/lib/order-types";
import { getMyOrders, getServiceCategories } from "@/services/order.service";
import { getPosts } from "@/services/post.service";
import { WelcomePage } from "./WelcomePage";

function statusVariant(status: BoardOrder["status"]) {
  if (status === "unconfirmed" || status === "finished") return "warning" as const;
  if (status === "declined") return "danger" as const;
  if (status === "fulfilled" || status === "delivered") return "success" as const;
  return "blue" as const;
}

export function HomePage() {
  const { query } = useGlobalSearch();
  const { user } = useSession();
  const userId = user?.id;
  const [categoryState, setCategoryState] = useState({
    categories: [] as { name: string; slug: string }[],
    isLoading: true,
    error: "",
  });
  const [orderState, setOrderState] = useState({
    orders: [] as BoardOrder[],
    isLoading: true,
    error: "",
  });
  const [promoState, setPromoState] = useState({
    posts: [] as Awaited<ReturnType<typeof getPosts>>,
    isLoading: true,
    error: "",
  });
  const searchTerm = query.trim().toLocaleLowerCase("id");

  useEffect(() => {
    if (!userId) return;
    const controller = new AbortController();
    getServiceCategories(controller.signal)
      .then((categories) => {
        setCategoryState({ categories, isLoading: false, error: "" });
      })
      .catch((error: unknown) => {
        if (error instanceof Error && error.name === "AbortError") return;
        setCategoryState({
          categories: [],
          isLoading: false,
          error: error instanceof Error ? error.message : "Kategori belum dapat dimuat.",
        });
      });
    getMyOrders(controller.signal)
      .then((orders) => {
        setOrderState({ orders, isLoading: false, error: "" });
      })
      .catch((error: unknown) => {
        if (error instanceof Error && error.name === "AbortError") return;
        setOrderState({
          orders: [],
          isLoading: false,
          error: error instanceof Error ? error.message : "Pesanan belum dapat dimuat.",
        });
      });
    getPosts({ filter: "promo" }, controller.signal)
      .then((posts) => setPromoState({ posts, isLoading: false, error: "" }))
      .catch((error: unknown) => {
        if (error instanceof Error && error.name === "AbortError") return;
        setPromoState({
          posts: [],
          isLoading: false,
          error: error instanceof Error ? error.message : "Promo belum dapat dimuat.",
        });
      });
    return () => controller.abort();
  }, [userId]);

  const filteredCategories = useMemo(
    () =>
      categoryState.categories
        .filter(({ name }) => !searchTerm || name.toLocaleLowerCase("id").includes(searchTerm))
        .map(({ name, slug }) => ({
          name,
          href: `/posts?category=${encodeURIComponent(slug)}`,
        })),
    [categoryState.categories, searchTerm],
  );

  const orderItems = useMemo(
    () =>
      orderState.orders.map((order) => ({
        id: order.id,
        title: `${order.eventName} · ${order.serviceName}`,
        orderTime: order.date,
        username: order.otherParty,
        metaLabel: `Pembayaran: ${order.paymentMethod}`,
        status: ORDER_STATUS_LABELS[order.status],
        statusVariant: statusVariant(order.status),
      })),
    [orderState.orders],
  );
  const filteredOrders = useMemo(
    () =>
      orderItems.filter(({ title, username, metaLabel, status }) =>
        `${title} ${username} ${metaLabel} ${status}`
          .toLocaleLowerCase("id")
          .includes(searchTerm),
      ),
    [orderItems, searchTerm],
  );

  if (!user) return <WelcomePage />;

  return (
    <div>
      <div className="grid w-full min-w-0 max-w-full grid-cols-[minmax(0,1fr)] items-start gap-6 lg:grid-cols-[minmax(0,1.35fr)_minmax(320px,0.85fr)]">
        <div className="order-2 space-y-5 lg:order-1">
          <QuickAccessTools query={query} />

          <section aria-labelledby="categories-heading" className="space-y-3">
            <h2
              className="text-lg font-semibold tracking-tight text-[#202124]"
              id="categories-heading"
            >
              Kategori layanan
            </h2>
            {categoryState.isLoading ? (
              <p className="text-sm text-on-surface-muted" role="status">
                Memuat kategori...
              </p>
            ) : categoryState.error ? (
              <EmptyState title="Kategori belum dapat dimuat" description={categoryState.error} />
            ) : filteredCategories.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {filteredCategories.map(({ name, href }) => (
                  <Link
                    className="group rounded-3xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0b57d0] focus-visible:ring-offset-2"
                    href={href}
                    key={name}
                  >
                    <Badge
                      variant="tonal"
                      className="rounded-full px-4 py-2 text-sm transition group-hover:bg-[#e8f0fe] group-hover:text-[#185abc]"
                    >
                      {name}
                    </Badge>
                  </Link>
                ))}
              </div>
            ) : (
              <EmptyState
                title={searchTerm ? "Kategori belum ditemukan" : "Belum ada kategori"}
                description={
                  searchTerm
                    ? "Coba kata kunci lain."
                    : "Kategori aktif akan muncul di sini."
                }
              />
            )}
          </section>

          <NewsPromo
            promos={promoState.posts}
            isLoading={promoState.isLoading}
            error={promoState.error}
          />
          <PopularPosts query={query} />
        </div>

        <aside className="order-1 w-full min-w-0 max-w-full overflow-hidden lg:sticky lg:top-6 lg:order-2">
          <ImportantOrders
            orders={filteredOrders}
            query={query}
            isLoading={orderState.isLoading}
            error={orderState.error}
          />
        </aside>
      </div>
      <CreateFab label="Create" />
    </div>
  );
}
