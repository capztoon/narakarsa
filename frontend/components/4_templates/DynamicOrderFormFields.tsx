"use client";

import { Input, Textarea } from "@/components/1_atoms";
import type { OrderFormField } from "@/lib/order-workflow";

export function DynamicOrderFormFields({
  fields,
  eventData,
  formData,
  onEventDataChange,
  onFormDataChange,
}: {
  fields: OrderFormField[];
  eventData: Record<string, string>;
  formData: Record<string, string | number | boolean>;
  onEventDataChange: (name: string, value: string) => void;
  onFormDataChange: (name: string, value: string | boolean) => void;
}) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {fields.map((field) => {
        const isEventField = Object.prototype.hasOwnProperty.call(eventData, field.name);
        const value = isEventField ? eventData[field.name] ?? "" : formData[field.name];
        const update = (nextValue: string | boolean) => {
          if (isEventField) {
            onEventDataChange(field.name, String(nextValue));
          } else {
            onFormDataChange(field.name, nextValue);
          }
        };

        if (field.type === "textarea") {
          return (
            <Textarea
              key={field.name}
              id={`order-field-${field.name}`}
              label={field.label}
              required={field.required}
              placeholder={field.placeholder}
              value={typeof value === "string" ? value : ""}
              onChange={(event) => update(event.target.value)}
              className="min-h-24"
            />
          );
        }

        if (field.type === "select") {
          return (
            <div key={field.name} className="w-full space-y-1.5">
              <label
                htmlFor={`order-field-${field.name}`}
                className="block px-1 text-xs font-medium text-on-surface-muted"
              >
                {field.label}{field.required && <span className="ml-1 text-danger">*</span>}
              </label>
              <select
                id={`order-field-${field.name}`}
                required={field.required}
                value={typeof value === "string" ? value : ""}
                onChange={(event) => update(event.target.value)}
                className="h-11 w-full rounded-xl border border-outline-strong/50 bg-white px-4 text-sm text-on-surface focus:border-2 focus:border-primary focus:outline-none"
              >
                <option value="">Pilih {field.label.toLocaleLowerCase("id")}</option>
                {(field.options ?? []).map((option) => (
                  <option key={option} value={option}>{option}</option>
                ))}
              </select>
            </div>
          );
        }

        if (field.type === "checkbox") {
          return (
            <label
              key={field.name}
              htmlFor={`order-field-${field.name}`}
              className="flex min-h-11 items-center gap-3 rounded-xl border border-outline-strong/50 bg-white px-4 py-2 text-sm text-on-surface"
            >
              <input
                id={`order-field-${field.name}`}
                type="checkbox"
                required={field.required}
                checked={value === true}
                onChange={(event) => update(event.target.checked)}
                className="size-4 accent-primary"
              />
              {field.label}
              {field.required && <span className="text-danger">*</span>}
            </label>
          );
        }

        return (
          <Input
            key={field.name}
            id={`order-field-${field.name}`}
            label={field.label}
            type={field.type}
            required={field.required}
            placeholder={field.placeholder}
            min={field.min}
            max={field.max}
            step={field.type === "number" ? "any" : undefined}
            value={typeof value === "string" || typeof value === "number" ? value : ""}
            onChange={(event) => update(event.target.value)}
          />
        );
      })}
    </div>
  );
}
