import assert from "node:assert/strict";
import test from "node:test";
import {
  catalogFormFieldSchema,
  createCheckoutSchema,
  parseCatalogFormSchema,
  validateCatalogFormData,
} from "./order.schemas";

test("catalog form schema requires options for select fields", () => {
  assert.equal(
    catalogFormFieldSchema.safeParse({
      name: "meal",
      label: "Pilihan menu",
      type: "select",
    }).success,
    false,
  );
});

test("catalog form data rejects missing required and invalid select values", () => {
  const fields = [
    { name: "theme", label: "Tema", type: "text" as const, required: true },
    {
      name: "meal",
      label: "Menu",
      type: "select" as const,
      options: ["A", "B"],
    },
  ];

  assert.deepEqual(validateCatalogFormData(fields, { meal: "C" }), [
    "Tema wajib diisi",
    "Pilihan Menu tidak valid",
  ]);
});

test("catalog form data validates numbers and accepts boolean fields", () => {
  const fields = [
    { name: "people", label: "Jumlah tamu", type: "number" as const, min: 1 },
    { name: "hasStage", label: "Panggung", type: "checkbox" as const },
  ];

  assert.deepEqual(
    validateCatalogFormData(fields, { people: "0", hasStage: true }),
    ["Jumlah tamu berada di luar batas yang diperbolehkan"],
  );
});

test("catalog form schemas reject duplicated and reserved field names", () => {
  assert.throws(() =>
    parseCatalogFormSchema([
      { name: "eventDate", label: "Tanggal", type: "date" },
    ]),
  );
  assert.throws(() =>
    parseCatalogFormSchema([
      { name: "theme", label: "Tema", type: "text" },
      { name: "theme", label: "Tema lain", type: "text" },
    ]),
  );
});

test("checkout schema rejects appointment times in the past", () => {
  const result = createCheckoutSchema.safeParse({
    eventTypeId: "00000000-0000-4000-8000-000000000001",
    eventData: {
      eventName: "Acara",
      eventDate: "2030-01-01",
      eventLocation: "Bandung",
    },
    paymentMethodId: "00000000-0000-4000-8000-000000000002",
    items: [
      {
        serviceId: "00000000-0000-4000-8000-000000000003",
        quantity: 1,
        formData: {},
        fulfillment: {
          mode: "APPOINTMENT",
          appointmentAt: new Date(Date.now() - 60_000).toISOString(),
        },
      },
    ],
  });

  assert.equal(result.success, false);
});
