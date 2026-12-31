import { randomUUID } from "node:crypto";
import { Router, type Request, type Response } from "express";
import { errors as joseErrors } from "jose";
import { Prisma } from "../generated/prisma/client";
import { prisma } from "../db/prisma";
import { verifyNeonAccessToken } from "../auth/neon-auth";
import {
  createCheckoutSchema,
  parseCatalogFormSchema,
  validateCatalogFormData,
} from "./order.schemas";

export const orderRouter = Router();

type CustomerResult =
  | { userId: string }
  | { status: number; error: string };
type AuthenticatedUserResult =
  | { userId: string; role: string }
  | { status: number; error: string };

async function getAuthenticatedUser(request: Request): Promise<AuthenticatedUserResult> {
  const token = request.header("authorization")?.match(/^Bearer ([^\s]+)$/)?.[1];
  if (!token) return { status: 401, error: "Authentication required" };

  let authUserId: string;
  try {
    const payload = await verifyNeonAccessToken(token);
    if (typeof payload.sub !== "string" || !payload.sub) {
      return { status: 401, error: "Invalid session" };
    }
    authUserId = payload.sub;
  } catch (error) {
    if (error instanceof joseErrors.JOSEError) {
      return { status: 401, error: "Invalid or expired session" };
    }
    throw error;
  }

  const user = await prisma.user.findUnique({
    where: { neon_auth_user_id: authUserId },
    select: {
      id: true,
      is_active: true,
      roles: { select: { name: true } },
    },
  });
  if (!user || user.is_active === false) {
    return { status: 404, error: "User profile not found" };
  }
  return { userId: user.id, role: user.roles.name };
}

async function getCustomer(request: Request): Promise<CustomerResult> {
  const user = await getAuthenticatedUser(request);
  if ("status" in user) return user;
  if (user.role !== "CUSTOMER") {
    return { status: 403, error: "Only customer accounts can create orders" };
  }
  return { userId: user.userId };
}

function sendCustomerError(
  result: Extract<CustomerResult, { status: number }>,
  response: Response,
) {
  response.status(result.status).json({ error: result.error });
}

function parseSearchParams(request: Request) {
  const params = new URL(request.originalUrl, "http://localhost").searchParams;
  return {
    search: params.get("search")?.trim() ?? "",
    city: params.get("city")?.trim() ?? "",
    eventTypeId: params.get("eventTypeId")?.trim() ?? "",
  };
}

function getJsonProperty(value: Prisma.JsonValue | null | undefined, key: string) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return undefined;
  return value[key];
}

function getJsonString(value: Prisma.JsonValue | null | undefined, key: string) {
  const property = getJsonProperty(value, key);
  return typeof property === "string" ? property : "";
}

function mapOrderStatus(code: string) {
  switch (code) {
    case "PENDING":
      return "unconfirmed";
    case "CONFIRMED":
    case "IN_PROGRESS":
      return "processed";
    case "IN_TRANSIT":
      return "inTransit";
    case "DELIVERED":
      return "delivered";
    case "COMPLETED":
      return "fulfilled";
    case "CANCELLED":
    case "REJECTED":
      return "declined";
    default:
      throw new Error(`Unsupported order status code: ${code}`);
  }
}

orderRouter.get("/event-types", async (request, response) => {
  const customer = await getCustomer(request);
  if (!("userId" in customer)) {
    sendCustomerError(customer, response);
    return;
  }

  const eventTypes = await prisma.event_types.findMany({
    orderBy: { name: "asc" },
    select: { id: true, name: true, description: true },
  });
  response.setHeader("Cache-Control", "no-store");
  response.json({ eventTypes });
});

orderRouter.get("/categories", async (request, response) => {
  const categories = await prisma.categories.findMany({
    where: { services: { some: { is_active: true } } },
    orderBy: { name: "asc" },
    select: { name: true, slug: true },
  });
  response.setHeader("Cache-Control", "no-store");
  response.json({ categories });
});

orderRouter.get("/vendors", async (request, response) => {
  const customer = await getCustomer(request);
  if (!("userId" in customer)) {
    sendCustomerError(customer, response);
    return;
  }

  const params = parseSearchParams(request);
  const eventTypeId = params.eventTypeId;
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(eventTypeId)) {
    response.status(400).json({ error: "Jenis acara tidak valid" });
    return;
  }
  if (params.search.length > 100 || params.city.length > 100) {
    response.status(400).json({ error: "Pencarian terlalu panjang" });
    return;
  }

  const serviceFilter = {
    is_active: true,
    service_event_types: { some: { event_type_id: eventTypeId } },
  };
  const vendors = await prisma.vendors.findMany({
    where: {
      is_open: true,
      users: {
        is_active: true,
        ...(params.city
          ? {
              vendor_application: {
                is: {
                  city: { contains: params.city, mode: "insensitive" },
                },
              },
            }
          : {}),
      },
      services: { some: serviceFilter },
      ...(params.search
        ? {
            OR: [
              { business_name: { contains: params.search, mode: "insensitive" } },
              { description: { contains: params.search, mode: "insensitive" } },
              {
                users: {
                  vendor_application: {
                    is: {
                      category: { contains: params.search, mode: "insensitive" },
                    },
                  },
                },
              },
              {
                services: {
                  some: {
                    ...serviceFilter,
                    name: { contains: params.search, mode: "insensitive" },
                  },
                },
              },
            ],
          }
        : {}),
    },
    orderBy: [{ rating_avg: "desc" }, { business_name: "asc" }],
    take: 50,
    select: {
      id: true,
      business_name: true,
      slug: true,
      logo_url: true,
      description: true,
      rating_avg: true,
      users: {
        select: {
          vendor_application: {
            select: { city: true, full_address: true },
          },
        },
      },
      services: {
        where: serviceFilter,
        select: { id: true },
      },
    },
  });

  response.setHeader("Cache-Control", "no-store");
  response.json({
    vendors: vendors.map((vendor) => ({
      id: vendor.id,
      name: vendor.business_name,
      slug: vendor.slug,
      logoUrl: vendor.logo_url,
      description: vendor.description,
      rating: vendor.rating_avg?.toString() ?? "0",
      city: vendor.users.vendor_application?.city ?? "",
      address: vendor.users.vendor_application?.full_address ?? "",
      catalogCount: vendor.services.length,
    })),
  });
});

orderRouter.get("/vendors/:vendorId/catalog", async (request, response) => {
  const customer = await getCustomer(request);
  if (!("userId" in customer)) {
    sendCustomerError(customer, response);
    return;
  }

  const vendorId = request.params.vendorId ?? "";
  const eventTypeId = new URL(request.originalUrl, "http://localhost").searchParams.get("eventTypeId") ?? "";
  const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  if (!uuidPattern.test(vendorId) || !uuidPattern.test(eventTypeId)) {
    response.status(400).json({ error: "Vendor atau jenis acara tidak valid" });
    return;
  }

  const vendor = await prisma.vendors.findFirst({
    where: { id: vendorId, is_open: true },
    select: {
      id: true,
      business_name: true,
      services: {
        where: {
          is_active: true,
          service_event_types: { some: { event_type_id: eventTypeId } },
        },
        orderBy: { name: "asc" },
        select: {
          id: true,
          name: true,
          description: true,
          base_price: true,
          price_type: true,
          item_type: true,
          form_schema: true,
          min_order: true,
          categories: { select: { name: true } },
          service_images: {
            orderBy: [{ is_primary: "desc" }, { id: "asc" }],
            take: 1,
            select: { image_url: true },
          },
        },
      },
    },
  });
  if (!vendor) {
    response.status(404).json({ error: "Vendor tidak ditemukan atau sedang tutup" });
    return;
  }

  response.setHeader("Cache-Control", "no-store");
  response.json({
    vendor: { id: vendor.id, name: vendor.business_name },
    catalog: vendor.services.map((service) => ({
      id: service.id,
      name: service.name,
      description: service.description,
      category: service.categories.name,
      basePrice: service.base_price.toString(),
      priceType: service.price_type,
      itemType: service.item_type,
      minOrder: service.min_order ?? 1,
      imageUrl: service.service_images[0]?.image_url ?? null,
      formSchema: parseCatalogFormSchema(service.form_schema),
    })),
  });
});

orderRouter.get("/payment-methods", async (request, response) => {
  const customer = await getCustomer(request);
  if (!("userId" in customer)) {
    sendCustomerError(customer, response);
    return;
  }

  const paymentMethods = await prisma.payment_methods.findMany({
    orderBy: { name: "asc" },
    select: { id: true, code: true, name: true },
  });
  response.setHeader("Cache-Control", "no-store");
  response.json({ paymentMethods });
});

orderRouter.get("/mine", async (request, response) => {
  const viewer = await getAuthenticatedUser(request);
  if ("status" in viewer) {
    sendCustomerError(viewer, response);
    return;
  }
  if (viewer.role !== "CUSTOMER" && viewer.role !== "VENDOR") {
    response.status(403).json({ error: "This account cannot view orders" });
    return;
  }

  const orders = await prisma.service_orders.findMany({
    where:
      viewer.role === "VENDOR"
        ? { vendors: { owner_user_id: viewer.userId } }
        : { customer_id: viewer.userId },
    orderBy: { created_at: "desc" },
    take: 100,
    include: {
      services: { select: { name: true } },
      vendors: { select: { business_name: true } },
      users: { select: { name: true } },
      order_statuses: { select: { code: true } },
      order_checkouts: { select: { event_data: true } },
      payments: {
        orderBy: { transaction_time: "desc" },
        take: 1,
        include: {
          payment_methods: { select: { name: true } },
          payment_statuses: { select: { name: true } },
        },
      },
    },
  });

  response.setHeader("Cache-Control", "no-store");
  response.json({
    orders: orders.map((order) => {
      const eventData = order.order_checkouts?.event_data;
      const fulfillment = getJsonProperty(order.form_data, "fulfillment");
      const fulfillmentMode = getJsonString(fulfillment, "mode");
      const deliveryMethod =
        fulfillmentMode === "DELIVERY"
          ? "Pengiriman kurir"
          : fulfillmentMode === "PICKUP"
            ? "Ambil sendiri"
            : "Janji temu";
      const payment = order.payments[0];
      const eventTime = getJsonString(eventData, "eventTime");
      const paymentMethod = payment
        ? `${payment.payment_methods.name} · ${payment.payment_statuses.name}`
        : "Belum dipilih";

      return {
        id: order.order_number,
        eventName: getJsonString(eventData, "eventName") || "Acara",
        serviceName: order.services.name,
        otherParty: viewer.role === "VENDOR" ? order.users.name : order.vendors.business_name,
        date: `${order.event_date.toISOString().slice(0, 10)}${eventTime ? ` · ${eventTime}` : ""}`,
        location:
          getJsonString(fulfillment, "deliveryAddress") ||
          getJsonString(eventData, "eventLocation"),
        amount: Number(order.total_price.toString()),
        status: mapOrderStatus(order.order_statuses.code),
        deliveryMethod,
        paymentMethod,
      };
    }),
  });
});

orderRouter.post("/checkout", async (request, response) => {
  const customer = await getCustomer(request);
  if (!("userId" in customer)) {
    sendCustomerError(customer, response);
    return;
  }

  const parsed = createCheckoutSchema.safeParse(request.body);
  if (!parsed.success) {
    response.status(400).json({
      error: "Data checkout tidak valid",
      details: parsed.error.issues.map((issue) => ({
        field: issue.path.join("."),
        message: issue.message,
      })),
    });
    return;
  }

  const input = parsed.data;
  const [eventType, paymentMethod, orderStatus, paymentStatus, services] = await Promise.all([
    prisma.event_types.findUnique({ where: { id: input.eventTypeId }, select: { id: true } }),
    prisma.payment_methods.findUnique({
      where: { id: input.paymentMethodId },
      select: { id: true },
    }),
    prisma.order_statuses.findUnique({ where: { code: "PENDING" }, select: { id: true } }),
    prisma.payment_statuses.findUnique({ where: { code: "PENDING" }, select: { id: true } }),
    prisma.services.findMany({
      where: {
        id: { in: input.items.map((item) => item.serviceId) },
        is_active: true,
        vendors: { is_open: true },
        service_event_types: { some: { event_type_id: input.eventTypeId } },
      },
      select: {
        id: true,
        vendor_id: true,
        name: true,
        vendors: { select: { owner_user_id: true } },
        base_price: true,
        price_type: true,
        item_type: true,
        min_order: true,
        form_schema: true,
      },
    }),
  ]);

  if (!eventType) {
    response.status(400).json({ error: "Jenis acara tidak ditemukan" });
    return;
  }
  if (!paymentMethod) {
    response.status(400).json({ error: "Metode pembayaran tidak ditemukan" });
    return;
  }
  if (!orderStatus || !paymentStatus) {
    response.status(503).json({ error: "Status pesanan belum dikonfigurasi" });
    return;
  }
  if (services.length !== new Set(input.items.map((item) => item.serviceId)).size) {
    response.status(400).json({
      error: "Salah satu katalog tidak tersedia untuk jenis acara ini",
    });
    return;
  }

  const serviceById = new Map(services.map((service) => [service.id, service]));
  for (const item of input.items) {
    const service = serviceById.get(item.serviceId);
    if (!service) continue;

    const minimum = service.min_order ?? 1;
    if (service.base_price.lessThan(0)) {
      response.status(400).json({
        error: `Harga katalog ${service.name} tidak valid`,
      });
      return;
    }
    if (item.quantity < minimum) {
      response.status(400).json({
        error: `${service.name} memiliki minimum pemesanan ${minimum}`,
      });
      return;
    }

    const expectedMode = service.item_type === "PRODUCT" ? ["DELIVERY", "PICKUP"] : ["APPOINTMENT"];
    if (!expectedMode.includes(item.fulfillment.mode)) {
      response.status(400).json({
        error:
          service.item_type === "PRODUCT"
            ? `Pilih pengiriman atau ambil sendiri untuk ${service.name}`
            : `Pilih jadwal janji temu untuk ${service.name}`,
      });
      return;
    }

    const fields = parseCatalogFormSchema(service.form_schema);
    const errors = validateCatalogFormData(fields, item.formData);
    const allowedFields = new Set(fields.map((field) => field.name));
    const hasUnknownField = Object.keys(item.formData).some((key) => !allowedFields.has(key));
    if (errors.length || hasUnknownField) {
      response.status(400).json({
        error: `Data katalog ${service.name} tidak valid`,
        details: [
          ...errors,
          ...(hasUnknownField ? ["Terdapat isian yang tidak dikenali"] : []),
        ],
      });
      return;
    }
  }

  const checkout = await prisma.$transaction(async (transaction) => {
    const checkoutRecord = await transaction.order_checkouts.create({
      data: {
        customer_id: customer.userId,
        event_type_id: input.eventTypeId,
        payment_method_id: input.paymentMethodId,
        event_data: input.eventData,
      },
      select: { id: true },
    });

    const orders = [];
    for (const item of input.items) {
      const service = serviceById.get(item.serviceId);
      if (!service) throw new Error("Validated catalog disappeared during checkout");

      const totalPrice = service.base_price.mul(item.quantity);
      const fulfillment =
        item.fulfillment.mode === "DELIVERY"
          ? {
              mode: item.fulfillment.mode,
              deliveryAddress: item.fulfillment.deliveryAddress,
            }
          : item.fulfillment.mode === "APPOINTMENT"
            ? {
                mode: item.fulfillment.mode,
                appointmentAt: item.fulfillment.appointmentAt,
              }
            : { mode: item.fulfillment.mode };
      const formData: Prisma.InputJsonObject = {
        catalog: item.formData,
        fulfillment,
      };
      const order = await transaction.service_orders.create({
        data: {
          order_number: `ORD-${randomUUID().toUpperCase()}`,
          checkout_id: checkoutRecord.id,
          customer_id: customer.userId,
          vendor_id: service.vendor_id,
          service_id: service.id,
          order_status_id: orderStatus.id,
          total_price: totalPrice,
          event_date: new Date(`${input.eventData.eventDate}T00:00:00.000Z`),
          form_data: formData,
        },
        select: {
          id: true,
          order_number: true,
          total_price: true,
        },
      });
      await transaction.payments.create({
        data: {
          order_id: order.id,
          payment_method_id: paymentMethod.id,
          payment_status_id: paymentStatus.id,
          amount: totalPrice,
        },
      });
      await transaction.notifications.create({
        data: {
          user_id: service.vendors.owner_user_id,
          actor_id: customer.userId,
          type: "ORDER_CREATED",
          title: `Pesanan baru untuk ${service.name}`,
          detail: `Nomor pesanan ${order.order_number}.`,
        },
      });
      orders.push({
        id: order.id,
        orderNumber: order.order_number,
        totalPrice: order.total_price.toString(),
        catalogName: service.name,
      });
    }

    return { id: checkoutRecord.id, orders };
  });

  response.status(201).json(checkout);
});
