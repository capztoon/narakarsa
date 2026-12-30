import { z } from "zod";

export const orderFormFieldSchema = z.object({
  name: z.string(),
  label: z.string(),
  type: z.enum(["text", "textarea", "number", "date", "time", "select", "checkbox"]),
  required: z.boolean().optional(),
  placeholder: z.string().optional(),
  options: z.array(z.string()).optional(),
  min: z.number().optional(),
  max: z.number().optional(),
});

export const eventTypeSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string().nullable(),
});

export const orderCatalogSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string().nullable(),
  category: z.string(),
  basePrice: z.string(),
  priceType: z.enum(["FIXED_PACKAGE", "PER_UNIT", "PER_PERSON"]),
  itemType: z.enum(["PRODUCT", "SERVICE"]),
  minOrder: z.number(),
  imageUrl: z.string().nullable(),
  formSchema: z.array(orderFormFieldSchema),
});

export const orderVendorSchema = z.object({
  id: z.string(),
  name: z.string(),
  slug: z.string(),
  logoUrl: z.string().nullable(),
  description: z.string().nullable(),
  rating: z.string(),
  city: z.string(),
  address: z.string(),
  catalogCount: z.number(),
});

export const paymentMethodSchema = z.object({
  id: z.string(),
  code: z.string(),
  name: z.string(),
});

const fieldValueSchema = z.union([z.string(), z.number(), z.boolean()]);

export const orderDraftItemSchema = z.object({
  id: z.string(),
  vendorId: z.string(),
  vendorName: z.string(),
  catalog: orderCatalogSchema,
  quantity: z.number().int().min(1),
  formData: z.record(z.string(), fieldValueSchema),
  fulfillment: z
    .discriminatedUnion("mode", [
      z.object({
        mode: z.literal("DELIVERY"),
        deliveryAddress: z.string(),
      }),
      z.object({ mode: z.literal("PICKUP") }),
      z.object({
        mode: z.literal("APPOINTMENT"),
        appointmentAt: z.string(),
      }),
    ])
    .nullable(),
});

export const orderDraftSchema = z.object({
  eventType: eventTypeSchema.nullable(),
  location: z
    .object({
      fullAddress: z.string(),
      city: z.string(),
      postalCode: z.string(),
      latitude: z.number(),
      longitude: z.number(),
    })
    .nullable(),
  selectedVendor: z.object({ id: z.string(), name: z.string() }).nullable(),
  selectedCatalog: orderCatalogSchema.nullable(),
  eventData: z.record(z.string(), z.string()),
  currentFormData: z.record(z.string(), fieldValueSchema),
  items: z.array(orderDraftItemSchema),
  paymentMethodId: z.string(),
});

export type OrderFormField = z.infer<typeof orderFormFieldSchema>;
export type EventType = z.infer<typeof eventTypeSchema>;
export type OrderCatalog = z.infer<typeof orderCatalogSchema>;
export type OrderVendor = z.infer<typeof orderVendorSchema>;
export type PaymentMethod = z.infer<typeof paymentMethodSchema>;
export type OrderDraftItem = z.infer<typeof orderDraftItemSchema>;
export type OrderDraft = z.infer<typeof orderDraftSchema>;

export const BASE_EVENT_FIELDS: OrderFormField[] = [
  {
    name: "eventName",
    label: "Nama acara",
    type: "text",
    required: true,
    placeholder: "Contoh: Pernikahan Alya dan Reza",
  },
  { name: "eventDate", label: "Tanggal acara", type: "date", required: true },
  { name: "eventTime", label: "Waktu acara", type: "time" },
  {
    name: "eventLocation",
    label: "Lokasi acara",
    type: "textarea",
    required: true,
    placeholder: "Masukkan alamat atau nama lokasi acara",
  },
  {
    name: "guestCount",
    label: "Perkiraan jumlah tamu",
    type: "number",
    min: 1,
    placeholder: "Contoh: 100",
  },
  {
    name: "notes",
    label: "Catatan untuk vendor",
    type: "textarea",
    placeholder: "Tambahkan kebutuhan atau informasi lain",
  },
];

export const INITIAL_ORDER_DRAFT: OrderDraft = {
  eventType: null,
  location: null,
  selectedVendor: null,
  selectedCatalog: null,
  eventData: {
    eventName: "",
    eventDate: "",
    eventTime: "",
    eventLocation: "",
    guestCount: "",
    notes: "",
  },
  currentFormData: {},
  items: [],
  paymentMethodId: "",
};
