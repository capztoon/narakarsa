"use client";

import { useEffect, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/1_atoms";
import { DynamicOrderFormFields } from "@/components/4_templates/DynamicOrderFormFields";
import { OrderStepFrame } from "@/components/4_templates/OrderStepFrame";
import { useOrderDraft } from "@/components/4_templates/OrderDraftContext";
import { BASE_EVENT_FIELDS } from "@/lib/order-workflow";

const BASE_FIELD_NAMES = new Set(BASE_EVENT_FIELDS.map((field) => field.name));

export default function EventDetailsPage() {
  const router = useRouter();
  const { draft, setDraft, isRestored } = useOrderDraft();

  useEffect(() => {
    if (!isRestored) return;
    if (!draft.eventType) {
      router.replace("/orders/new-order/event-type");
    } else if (!draft.selectedVendor) {
      router.replace("/orders/new-order/choose-vendor");
    } else if (!draft.selectedCatalog) {
      router.replace("/orders/new-order/choose-catalog");
    }
  }, [draft.eventType, draft.selectedCatalog, draft.selectedVendor, isRestored, router]);

  const catalogFields = (draft.selectedCatalog?.formSchema ?? []).filter(
    (field) => !BASE_FIELD_NAMES.has(field.name),
  );
  const fields = [...BASE_EVENT_FIELDS, ...catalogFields];

  function handleContinue(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const selectedCatalog = draft.selectedCatalog;
    const selectedVendor = draft.selectedVendor;
    if (!selectedCatalog || !selectedVendor || !draft.eventType) return;

    setDraft((current) => ({
      ...current,
      items: [
        ...current.items,
        {
          id: globalThis.crypto.randomUUID(),
          vendorId: selectedVendor.id,
          vendorName: selectedVendor.name,
          catalog: selectedCatalog,
          quantity: selectedCatalog.minOrder,
          formData: current.currentFormData,
          fulfillment: null,
        },
      ],
      selectedVendor: null,
      selectedCatalog: null,
      currentFormData: {},
    }));
    router.push("/orders/new-order/checkout");
  }

  if (!isRestored || !draft.selectedCatalog || !draft.selectedVendor) {
    return (
      <OrderStepFrame
        step={4}
        title="Detail acara"
        subtitle="Isi detail yang dibutuhkan vendor."
        fallbackHref="/orders/new-order/choose-catalog"
      >
        <div className="min-h-40" aria-busy="true" />
      </OrderStepFrame>
    );
  }

  return (
    <OrderStepFrame
      step={4}
      title="Detail acara"
      subtitle={`${draft.selectedCatalog.name} · ${draft.selectedVendor.name}`}
      fallbackHref="/orders/new-order/choose-catalog"
    >
      <form
        onSubmit={handleContinue}
        className="min-w-0 space-y-5 rounded-3xl border border-outline bg-white p-4 sm:p-7"
      >
        <div>
          <h2 className="font-semibold text-on-surface">Informasi acara</h2>
          <p className="mt-1 text-sm text-on-surface-muted">
            Detail acara akan dibagikan kepada vendor yang kamu pilih.
          </p>
        </div>
        <DynamicOrderFormFields
          fields={fields}
          eventData={draft.eventData}
          formData={draft.currentFormData}
          onEventDataChange={(name, value) =>
            setDraft((current) => ({
              ...current,
              eventData: { ...current.eventData, [name]: value },
            }))
          }
          onFormDataChange={(name, value) =>
            setDraft((current) => ({
              ...current,
              currentFormData: { ...current.currentFormData, [name]: value },
            }))
          }
        />
        <div className="border-t border-outline pt-4">
          <Button type="submit" className="w-full sm:ml-auto sm:w-auto">
            Lanjut ke checkout
          </Button>
        </div>
      </form>
    </OrderStepFrame>
  );
}