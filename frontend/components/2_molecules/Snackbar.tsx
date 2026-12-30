import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export type SnackbarVariant = "error" | "success";
export type SnackbarAppearance = "solid" | "transparent";

export interface SnackbarAction {
  label: string;
  onClick: () => void;
}

interface SnackbarProps {
  message: ReactNode;
  variant: SnackbarVariant;
  appearance?: SnackbarAppearance;
  action?: SnackbarAction;
  onDismiss?: () => void;
  className?: string;
  live?: "polite" | "assertive";
}

export function Snackbar({
  message,
  variant,
  appearance = "solid",
  action,
  onDismiss,
  className,
  live,
}: SnackbarProps) {
  const tone =
    variant === "error"
      ? appearance === "solid"
        ? "bg-danger text-white"
        : "text-danger"
      : appearance === "solid"
        ? "bg-green-700 text-white"
        : "text-green-700";

  return (
    <div
      role={variant === "error" ? "alert" : "status"}
      aria-live={live ?? (variant === "error" ? "assertive" : "polite")}
      className={cn(
        "flex items-center gap-3 rounded-xl text-sm",
        appearance === "solid" ? "px-4 py-3 shadow-lg" : "bg-transparent px-1 py-0.5",
        tone,
        className,
      )}
    >
      {onDismiss ? (
        <button
          type="button"
          onClick={onDismiss}
          className="min-w-0 flex-1 text-left focus-visible:outline-none focus-visible:underline"
        >
          {message}
          <span className="sr-only"> Tutup notifikasi</span>
        </button>
      ) : (
        <div className="min-w-0 flex-1">{message}</div>
      )}
      {action && (
        <button
          type="button"
          onClick={() => {
            onDismiss?.();
            action.onClick();
          }}
          className="shrink-0 rounded px-1 font-semibold underline underline-offset-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-current"
        >
          {action.label}
        </button>
      )}
    </div>
  );
}
