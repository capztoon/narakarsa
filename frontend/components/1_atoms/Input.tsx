import { InputHTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/utils";
import { RequiredMarker } from "./RequiredMarker";

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  feedback?: ReactNode;
  trailingAction?: ReactNode;
  leftIcon?: ReactNode;
  leadingAddon?: ReactNode;
  variant?: "outlined" | "search";
}

export function Input({
  label,
  error,
  feedback,
  trailingAction,
  required,
  leftIcon,
  leadingAddon,
  variant = "outlined",
  className,
  id,
  ...props
}: InputProps) {
  const isSearch = variant === "search";
  const hasLeadingAddon = Boolean(leadingAddon);

  return (
    <div className="w-full space-y-1.5">
      {label && (
        <label htmlFor={id} className="block px-1 text-xs font-medium text-on-surface-muted">
          {label}
          {required && <RequiredMarker />}
        </label>
      )}
      <div
        className={cn(
          "relative flex items-center",
          hasLeadingAddon &&
            "h-11 overflow-hidden rounded-xl border border-outline-strong/50 bg-white focus-within:border-2 focus-within:border-primary",
          hasLeadingAddon && error && "border-danger focus-within:border-danger",
        )}
      >
        {hasLeadingAddon ? (
          <span className="flex h-full w-12 shrink-0 items-center justify-center border-r border-outline text-on-surface-muted">
            {leadingAddon}
          </span>
        ) : leftIcon ? (
          <span className="pointer-events-none absolute left-4 text-on-surface-muted">
            {leftIcon}
          </span>
        ) : null}
        <input
          id={id}
          required={required}
          className={cn(
            "text-sm text-on-surface placeholder:text-on-surface-muted/70 transition focus:outline-none",
            hasLeadingAddon
              ? "h-full min-w-0 flex-1 border-0 bg-transparent px-4 focus:border-0"
              : isSearch
                ? "h-12 w-full rounded-full bg-surface-high px-5 focus:bg-white focus:shadow-md focus:ring-1 focus:ring-outline"
                : "h-11 w-full rounded-xl border border-outline-strong/50 bg-white px-4 focus:border-2 focus:border-primary",
            leftIcon && !hasLeadingAddon ? "pl-11" : "",
            error && !hasLeadingAddon ? "border-danger focus:border-danger" : "",
            className
          )}
          {...props}
        />
        {trailingAction && (
          <div className="absolute right-1 top-1/2 -translate-y-1/2">
            {trailingAction}
          </div>
        )}
      </div>
      {error && <p className="px-1 text-xs text-danger">{error}</p>}
      {feedback && <div className="px-1">{feedback}</div>}
    </div>
  );
}