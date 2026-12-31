import { z } from "zod";
import {
  eventTypeSchema,
  orderCatalogSchema,
  orderVendorSchema,
  paymentMethodSchema,
  type OrderDraft,
  type OrderVendor,
} from "@/lib/order-workflow";
import type { BoardOrder } from "@/lib/order-types";

const eventTypesResponseSchema = z.object({
  eventTypes: z.array(eventTypeSchema),
});
const categoriesResponseSchema = z.object({
  categories: z.array(z.object({ name: z.string(), slug: z.string() })),
});
const vendorsResponseSchema = z.object({
  vendors: z.array(orderVendorSchema),
});
const catalogResponseSchema = z.object({
  vendor: z.object({ id: z.string(), name: z.string() }),
  catalog: z.array(orderCatalogSchema),
});
const paymentMethodsResponseSchema = z.object({
  paymentMethods: z.array(paymentMethodSchema),
});
const checkoutResponseSchema = z.object({
  id: z.string(),
  orders: z.array(
    z.object({
      id: z.string(),
      orderNumber: z.string(),
      totalPrice: z.string(),
      catalogName: z.string(),
    }),
  ),
});
const apiErrorSchema = z.object({ error: z.string() });
const boardOrderSchema = z.object({
  id: z.string(),
  eventName: z.string(),
  serviceName: z.string(),
  otherParty: z.string(),
  date: z.string(),
  location: z.string(),
  amount: z.number(),
  status: z.enum([
    "unconfirmed",
    "processed",
    "inTransit",
    "delivered",
    "finished",
    "fulfilled",
    "declined",
  ]),
  deliveryMethod: z.string(),
  paymentMethod: z.string(),
});

async function requestJson<T>(
  path: string,
  schema: z.ZodType<T>,
  init?: RequestInit,
): Promise<T> {
  const response = await fetch(path, { cache: "no-store", ...init });
  let body: unknown;
  try {
    body = await response.json();
  } catch {
    throw new Error("Server mengirim respons yang tidak dapat dibaca.");
  }

  if (!response.ok) {
    const parsedError = apiErrorSchema.safeParse(body);
    throw new Error(
      parsedError.success
        ? parsedError.data.error
        : "Permintaan gagal. Silakan coba lagi.",
    );
  }

  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    console.error("Order API response did not match its schema.", parsed.error);
    throw new Error("Respons server tidak sesuai format.");
  }
  return parsed.data;
}

export async function getEventTypes(signal?: AbortSignal) {
  const response = await requestJson("/api/orders/event-types", eventTypesResponseSchema, {
    signal,
  });
  return response.eventTypes;
}

export async function getServiceCategories(signal?: AbortSignal) {
  const response = await requestJson(
    "/api/orders/categories",
    categoriesResponseSchema,
    { signal },
  );
  return response.categories;
}

export async function getVendors(
  filters: { eventTypeId: string; search: string; city: string },
  signal?: AbortSignal,
): Promise<OrderVendor[]> {
  const params = new URLSearchParams({ eventTypeId: filters.eventTypeId });
  if (filters.search) params.set("search", filters.search);
  if (filters.city) params.set("city", filters.city);
  const response = await requestJson(
    `/api/orders/vendors?${params.toString()}`,
    vendorsResponseSchema,
    { signal },
  );
  return response.vendors;
}

export async function getVendorCatalog(
  vendorId: string,
  eventTypeId: string,
  signal?: AbortSignal,
) {
  return requestJson(
    `/api/orders/vendors/${encodeURIComponent(vendorId)}/catalog?eventTypeId=${encodeURIComponent(eventTypeId)}`,
    catalogResponseSchema,
    { signal },
  );
}

export async function getPaymentMethods(signal?: AbortSignal) {
  const response = await requestJson("/api/orders/payment-methods", paymentMethodsResponseSchema, {
    signal,
  });
  return response.paymentMethods;
}

export async function getMyOrders(signal?: AbortSignal): Promise<BoardOrder[]> {
  const response = await requestJson(
    "/api/orders/mine",
    z.object({ orders: z.array(boardOrderSchema) }),
    { signal },
  );
  return response.orders;
}

export async function createCheckout(draft: OrderDraft) {
  if (!draft.eventType || !draft.paymentMethodId) {
    throw new Error("Jenis acara atau metode pembayaran belum dipilih.");
  }

  const response = await requestJson("/api/orders/checkout", checkoutResponseSchema, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      eventTypeId: draft.eventType.id,
      eventData: draft.eventData,
      paymentMethodId: draft.paymentMethodId,
      items: draft.items.map((item) => ({
        serviceId: item.catalog.id,
        quantity: item.quantity,
        formData: item.formData,
        fulfillment: item.fulfillment,
      })),
    }),
  });
  return response;
}
