import { cn } from "@/lib/utils";
import { LayoutGrid, List } from "lucide-react";

interface SwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label?: string;
  disabled?: boolean;
}

export function Switch({ checked, onChange, label, disabled }: SwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label ?? "Pilih tampilan"}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className="group relative inline-flex h-10 w-24 items-center justify-between rounded-full bg-transparent p-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-40"
    >
      <span
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute left-1 top-1.5 h-7 w-10 rounded-full bg-primary shadow-sm transition-transform duration-200 ease-out",
          checked && "translate-x-12",
        )}
      />
      <span
        aria-hidden="true"
        className={cn(
          "relative z-10 inline-flex h-10 w-12 items-center justify-center transition-colors",
          checked ? "text-on-surface-muted" : "text-white",
        )}
      >
        <LayoutGrid className="h-4 w-4" />
      </span>
      <span
        aria-hidden="true"
        className={cn(
          "relative z-10 inline-flex h-10 w-12 items-center justify-center transition-colors",
          checked ? "text-white" : "text-on-surface-muted",
        )}
      >
        <List className="h-4 w-4" />
      </span>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 -bottom-px h-0.5 origin-center scale-x-0 bg-primary transition-transform duration-200 group-hover:scale-x-100 group-focus-visible:scale-x-100"
      />
    </button>
  );
}
