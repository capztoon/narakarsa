"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  Snackbar,
  type SnackbarAction,
  type SnackbarAppearance,
  type SnackbarVariant,
} from "@/components/2_molecules/Snackbar";

interface SnackbarOptions {
  variant: SnackbarVariant;
  appearance?: SnackbarAppearance;
  durationMs?: number;
  action?: SnackbarAction;
}

interface SnackbarContextValue {
  showSnackbar: (message: string, options: SnackbarOptions) => void;
  dismissSnackbar: () => void;
}

interface ActiveSnackbar extends SnackbarOptions {
  message: string;
  appearance: SnackbarAppearance;
}

const SnackbarContext = createContext<SnackbarContextValue | null>(null);

export function SnackbarProvider({ children }: { children: ReactNode }) {
  const [snackbar, setSnackbar] = useState<ActiveSnackbar | null>(null);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const dismissSnackbar = useCallback(() => {
    if (timeoutRef.current !== null) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
    setSnackbar(null);
  }, []);

  const showSnackbar = useCallback(
    (message: string, options: SnackbarOptions) => {
      if (timeoutRef.current !== null) clearTimeout(timeoutRef.current);

      setSnackbar({
        message,
        variant: options.variant,
        appearance: options.appearance ?? "solid",
        action: options.action,
      });

      const durationMs = options.durationMs ?? 5000;
      timeoutRef.current =
        durationMs > 0
          ? setTimeout(() => {
              timeoutRef.current = null;
              setSnackbar(null);
            }, durationMs)
          : null;
    },
    [],
  );

  useEffect(
    () => () => {
      if (timeoutRef.current !== null) clearTimeout(timeoutRef.current);
    },
    [],
  );

  const value = useMemo(
    () => ({ showSnackbar, dismissSnackbar }),
    [dismissSnackbar, showSnackbar],
  );

  return (
    <SnackbarContext.Provider value={value}>
      <div className="pointer-events-none fixed inset-x-0 top-20 z-[120] flex justify-center px-4">
        {snackbar && (
          <Snackbar
            message={snackbar.message}
            variant={snackbar.variant}
            appearance={snackbar.appearance}
            action={snackbar.action}
            onDismiss={dismissSnackbar}
            className="pointer-events-auto w-full max-w-lg"
          />
        )}
      </div>
      {children}
    </SnackbarContext.Provider>
  );
}

export function useSnackbar() {
  const context = useContext(SnackbarContext);
  if (!context) {
    throw new Error("useSnackbar must be used within SnackbarProvider.");
  }
  return context;
}
