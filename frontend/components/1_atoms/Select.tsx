import { Select as BaseSelect } from "@base-ui/react/select";
import { Check, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import type { ReactNode } from "react";
import { RequiredMarker } from "./RequiredMarker";

export interface SelectOption<Value extends string = string> {
  label: string;
  value: Value;
}

interface SelectProps<Value extends string> {
  label?: string;
  options: SelectOption<Value>[];
  placeholder?: string;
  error?: string;
  feedback?: ReactNode;
  required?: boolean;
  value: Value | null;
  onValueChange: (value: Value) => void;
  className?: string;
  disabled?: boolean;
  iconOnly?: boolean;
  fillHeight?: boolean;
  underlineOnHover?: boolean;
  id?: string;
  "aria-label"?: string;
}

export function Select<Value extends string>({
  label,
  options,
  placeholder,
  error,
  feedback,
  required,
  value,
  onValueChange,
  className,
  disabled,
  iconOnly = false,
  fillHeight = false,
  underlineOnHover = false,
  id,
  "aria-label": ariaLabel,
}: SelectProps<Value>) {
  return (
    <div className={cn("w-full space-y-1.5", fillHeight && "h-full")}>
      <BaseSelect.Root
        items={options}
        value={value}
        disabled={disabled}
        onValueChange={(nextValue) => {
          const option = options.find(({ value: optionValue }) => optionValue === nextValue);
          if (option) onValueChange(option.value);
        }}
      >
        {label && (
          <BaseSelect.Label className="mb-1.5 block px-1 text-xs font-medium text-on-surface-muted">
            {label}
            {required && <RequiredMarker />}
          </BaseSelect.Label>
        )}
        <BaseSelect.Trigger
          id={id}
          aria-label={ariaLabel}
          aria-invalid={error ? true : undefined}
          aria-required={required || undefined}
          className={cn(
            "relative flex h-11 w-full cursor-pointer items-center justify-between gap-2 rounded-xl border border-outline-strong/50 bg-white px-4 pr-3 text-sm text-on-surface transition-colors data-placeholder:text-on-surface-muted/70 hover:bg-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 disabled:cursor-not-allowed disabled:opacity-50",
            error && "border-danger",
            iconOnly && "justify-center px-0 pr-0",
            underlineOnHover &&
              "group",
            className,
          )}
        >
          {!iconOnly && <BaseSelect.Value placeholder={placeholder} />}
          <BaseSelect.Icon>
            <ChevronDown className="h-4 w-4 shrink-0 text-on-surface-muted" aria-hidden="true" />
          </BaseSelect.Icon>
          {underlineOnHover && (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 -bottom-px h-0.5 origin-center scale-x-0 bg-primary transition-transform duration-200 group-hover:scale-x-100 group-focus-visible:scale-x-100 group-data-popup-open:scale-x-100"
            />
          )}
        </BaseSelect.Trigger>
        <BaseSelect.Portal>
          <BaseSelect.Positioner className="z-50 outline-none" sideOffset={4} align="start">
            <BaseSelect.Popup className="min-w-40 origin-[var(--transform-origin)] overflow-hidden rounded-xl border border-outline bg-white p-1 text-on-surface shadow-lg outline-none transition-[opacity,scale] duration-100 data-starting-style:scale-95 data-starting-style:opacity-0 data-ending-style:scale-95 data-ending-style:opacity-0">
              <BaseSelect.List className="max-h-60 overflow-y-auto">
                {options.map((option) => (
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
      {error && <p className="px-1 text-xs text-danger">{error}</p>}
      {feedback && <div className="px-1">{feedback}</div>}
    </div>
  );
}
