"use client";

import { Select as BaseSelect } from "@base-ui/react/select";
import { Check, ChevronDown } from "lucide-react";
import {
  type ComponentType,
  type FocusEventHandler,
  type ReactNode,
  useState,
} from "react";
import PhoneNumberInput, { type Country } from "react-phone-number-input";
import "react-phone-number-input/style.css";
import { RequiredMarker } from "./RequiredMarker";

interface CountryOption {
  value?: Country;
  label: string;
  divider?: boolean;
}

interface CountryIconProps {
  country?: Country;
  label: string;
  aspectRatio?: number;
  "aria-hidden"?: boolean;
}

interface CountrySelectProps {
  value?: Country;
  options: CountryOption[];
  onChange: (value?: Country) => void;
  iconComponent: ComponentType<CountryIconProps>;
  disabled?: boolean;
  readOnly?: boolean;
  "aria-label"?: string;
  onFocus?: FocusEventHandler<HTMLElement>;
  onBlur?: FocusEventHandler<HTMLElement>;
}

interface PhoneInputProps {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
  autoComplete?: string;
  error?: string;
  feedback?: ReactNode;
}

function defaultCountry(): Country {
  return "ID";
}

function CountrySelect({
  value,
  options,
  onChange,
  iconComponent: CountryIcon,
  disabled,
  readOnly,
  "aria-label": ariaLabel,
  onFocus,
  onBlur,
}: CountrySelectProps) {
  const selectableOptions = options.filter((option) => !option.divider);
  const selectedValue = value ?? "ZZ";
  const selectedOption = selectableOptions.find(
    (option) => (option.value ?? "ZZ") === selectedValue,
  );
  const items = selectableOptions.map((option) => ({
    value: option.value ?? "ZZ",
    label: option.label,
  }));

  return (
    <div className="PhoneInputCountry">
      <BaseSelect.Root
        items={items}
        value={selectedValue}
        onValueChange={(nextValue) => {
          if (nextValue !== null) {
            const nextOption = selectableOptions.find(
              (option) => (option.value ?? "ZZ") === nextValue,
            );
            if (nextOption) onChange(nextOption.value);
          }
        }}
      >
        <BaseSelect.Trigger
          aria-label={ariaLabel}
          disabled={disabled || readOnly}
          onFocus={onFocus}
          onBlur={onBlur}
          className="flex h-10 cursor-pointer items-center gap-1 rounded-lg px-2 text-sm text-on-surface-muted outline-none transition-colors hover:bg-surface focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary/40 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <CountryIcon
            aria-hidden={true}
            country={value}
            label={selectedOption?.label ?? ""}
          />
          <ChevronDown className="h-4 w-4 shrink-0" aria-hidden="true" />
        </BaseSelect.Trigger>
        <BaseSelect.Portal>
          <BaseSelect.Positioner className="z-50 outline-none" sideOffset={4} align="start">
            <BaseSelect.Popup className="w-72 max-w-[calc(100vw-2rem)] origin-[var(--transform-origin)] overflow-hidden rounded-xl border border-outline bg-white p-1 text-on-surface shadow-lg outline-none transition-[opacity,scale] duration-100 data-starting-style:scale-95 data-starting-style:opacity-0 data-ending-style:scale-95 data-ending-style:opacity-0">
              <BaseSelect.List className="max-h-60 overflow-y-auto">
                {items.map((option) => (
                  <BaseSelect.Item
                    key={option.value}
                    value={option.value}
                    className="grid min-h-9 cursor-pointer grid-cols-[1rem_1fr] items-center gap-2 rounded-lg px-2.5 text-sm outline-none data-highlighted:bg-surface data-selected:bg-tonal data-selected:text-on-tonal"
                  >
                    <BaseSelect.ItemIndicator className="col-start-1 flex items-center justify-center">
                      <Check className="h-4 w-4" aria-hidden="true" />
                    </BaseSelect.ItemIndicator>
                    <BaseSelect.ItemText className="col-start-2">
                      {option.label}
                    </BaseSelect.ItemText>
                  </BaseSelect.Item>
                ))}
              </BaseSelect.List>
            </BaseSelect.Popup>
          </BaseSelect.Positioner>
        </BaseSelect.Portal>
      </BaseSelect.Root>
    </div>
  );
}

export function PhoneInput({
  id,
  label,
  value,
  onChange,
  required,
  autoComplete,
  error,
  feedback,
}: PhoneInputProps) {
  const [country] = useState<Country>(defaultCountry);

  return (
    <div className="w-full space-y-1.5">
      <label htmlFor={id} className="block px-1 text-xs font-medium text-on-surface-muted">
        {label}
        {required && <RequiredMarker />}
      </label>
      <PhoneNumberInput
        id={id}
        international
        defaultCountry={country}
        countrySelectComponent={CountrySelect}
        countrySelectProps={{ "aria-label": `${label} country code` }}
        value={value || undefined}
        onChange={(nextValue) => onChange(nextValue ?? "")}
        required={required}
        autoComplete={autoComplete}
        className="narakarsa-phone-input"
        numberInputProps={{
          "aria-invalid": error ? true : undefined,
          "aria-describedby": error ? `${id}-error` : undefined,
        }}
      />
      {error && (
        <p id={`${id}-error`} className="px-1 text-xs text-danger">
          {error}
        </p>
      )}
      {feedback && <div className="px-1">{feedback}</div>}
    </div>
  );
}
