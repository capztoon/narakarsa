import { z } from "zod";

export const catalogFormFieldSchema = z.object({
  name: z.string().regex(/^[A-Za-z][A-Za-z0-9_]*$/),
  label: z.string().min(1).max(100),
  type: z.enum(["text", "textarea", "number", "date", "time", "select", "checkbox"]),
  required: z.boolean().optional(),
  placeholder: z.string().max(200).optional(),
  options: z.array(z.string().min(1).max(100)).max(30).optional(),
  min: z.number().optional(),
  max: z.number().optional(),
}).superRefine((field, context) => {
  if (field.type === "select" && (!field.options || field.options.length === 0)) {
    context.addIssue({
      code: "custom",
      path: ["options"],
      message: "Select fields must define options",
    });
  }
});

export const orderEventDataSchema = z.object({
  eventName: z.string().trim().min(1).max(150),
  eventDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .refine((value) => {
      const date = new Date(`${value}T00:00:00.000Z`);
      return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
    })
    .refine((value) => value >= new Date().toISOString().slice(0, 10), {
      message: "Tanggal acara tidak boleh di masa lalu",
    }),
  eventTime: z
    .string()
    .max(10)
    .refine((value) => !value || /^([01]\d|2[0-3]):[0-5]\d$/.test(value))
    .optional()
    .default(""),
  eventLocation: z.string().trim().min(1).max(1000),
  guestCount: z
    .string()
    .max(20)
    .refine((value) => !value || (/^\d+$/.test(value) && Number(value) >= 1))
    .optional()
    .default(""),
  notes: z.string().max(2000).optional().default(""),
});

const fulfillmentSchema = z.discriminatedUnion("mode", [
  z.object({
    mode: z.literal("DELIVERY"),
    deliveryAddress: z.string().trim().min(5).max(1000),
  }),
  z.object({ mode: z.literal("PICKUP") }),
  z.object({
    mode: z.literal("APPOINTMENT"),
    appointmentAt: z
      .string()
      .datetime()
      .refine((value) => new Date(value).getTime() > Date.now(), {
        message: "Janji temu harus dijadwalkan di waktu mendatang",
      }),
  }),
]);

export const createCheckoutSchema = z.object({
  eventTypeId: z.string().uuid(),
  eventData: orderEventDataSchema,
  paymentMethodId: z.string().uuid(),
  items: z
    .array(
      z.object({
        serviceId: z.string().uuid(),
        quantity: z.number().int().min(1).max(1000),
        formData: z
          .record(z.string(), z.union([z.string(), z.number(), z.boolean()]))
          .default({}),
        fulfillment: fulfillmentSchema,
      }),
    )
    .min(1)
    .max(10),
});

export type CatalogFormField = z.infer<typeof catalogFormFieldSchema>;
export type CreateCheckoutInput = z.infer<typeof createCheckoutSchema>;

function isValidIsoDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export function parseCatalogFormSchema(value: unknown): CatalogFormField[] {
  const result = z.array(catalogFormFieldSchema).max(50).safeParse(value);
  if (!result.success) {
    throw new Error("Catalog form schema is invalid");
  }
  const reservedNames = new Set([
    "eventName",
    "eventDate",
    "eventTime",
    "eventLocation",
    "guestCount",
    "notes",
  ]);
  const names = new Set<string>();
  for (const field of result.data) {
    if (reservedNames.has(field.name) || names.has(field.name)) {
      throw new Error("Catalog form schema contains a duplicate or reserved field name");
    }
    names.add(field.name);
  }
  return result.data;
}

export function validateCatalogFormData(
  fields: CatalogFormField[],
  data: Record<string, unknown>,
): string[] {
  const errors: string[] = [];

  for (const field of fields) {
    const value = data[field.name];
    const isEmpty =
      value === undefined ||
      value === null ||
      value === "" ||
      (Array.isArray(value) && value.length === 0);

    if (field.type === "checkbox" && field.required && value !== true) {
      errors.push(`${field.label} wajib dipilih`);
      continue;
    }
    if (field.required && isEmpty) {
      errors.push(`${field.label} wajib diisi`);
      continue;
    }
    if (isEmpty) continue;

    if (field.type === "checkbox") {
      if (typeof value !== "boolean") {
        errors.push(`${field.label} harus berupa pilihan ya/tidak`);
      }
      continue;
    }

    if (field.type === "number") {
      if (typeof value !== "string" && typeof value !== "number") {
        errors.push(`${field.label} harus berupa angka`);
        continue;
      }
      const number = typeof value === "number" ? value : Number(value);
      if (!Number.isFinite(number)) {
        errors.push(`${field.label} harus berupa angka`);
      } else if (
        (field.min !== undefined && number < field.min) ||
        (field.max !== undefined && number > field.max)
      ) {
        errors.push(`${field.label} berada di luar batas yang diperbolehkan`);
      }
      continue;
    }

    if (typeof value !== "string") {
      errors.push(`${field.label} harus berupa teks`);
      continue;
    }

    if (field.type === "select" && !field.options?.includes(value)) {
      errors.push(`Pilihan ${field.label} tidak valid`);
    } else if (
      field.type === "date" &&
      !isValidIsoDate(value)
    ) {
      errors.push(`${field.label} harus berupa tanggal yang valid`);
    } else if (field.type === "time" && !/^([01]\d|2[0-3]):[0-5]\d$/.test(value)) {
      errors.push(`${field.label} harus berupa waktu yang valid`);
    }
  }

  return errors;
}
