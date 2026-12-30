"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { AuthUser } from "@/services/auth.service";
import { endCurrentSession, getCurrentSession } from "@/services/session.service";
import { rememberAccount } from "@/lib/saved-accounts";
import { useSnackbar } from "./SnackbarContext";

interface SessionContextValue {
  user: AuthUser | null;
  isLoading: boolean;
  error: string;
  setUser: (user: AuthUser | null) => void;
  signOut: () => Promise<void>;
}

const SessionContext = createContext<SessionContextValue | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const { showSnackbar } = useSnackbar();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    getCurrentSession()
      .then((currentUser) => {
        if (active) setUser(currentUser);
      })
      .catch((sessionError: unknown) => {
        if (active) {
          setError(
            sessionError instanceof Error
              ? sessionError.message
              : "Tidak dapat memverifikasi sesi login.",
          );
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (error) {
      showSnackbar(error, { variant: "error", appearance: "transparent" });
    }
  }, [error, showSnackbar]);

  useEffect(() => {
    if (!user) return;
    try {
      rememberAccount(user);
    } catch (storageError) {
      showSnackbar(
        storageError instanceof Error
          ? storageError.message
          : "Akun ini belum dapat disimpan di perangkat.",
        { variant: "error", appearance: "solid" },
      );
    }
  }, [showSnackbar, user]);

  const updateUser = useCallback((nextUser: AuthUser | null) => {
    setUser(nextUser);
    setError("");
  }, []);

  const signOut = useCallback(async () => {
    await endCurrentSession();
    setUser(null);
    setError("");
  }, []);

  const value = useMemo(
    () => ({ user, isLoading, error, setUser: updateUser, signOut }),
    [user, isLoading, error, updateUser, signOut],
  );

  return (
    <SessionContext.Provider value={value}>
      {children}
    </SessionContext.Provider>
  );
}

export function useSession() {
  const context = useContext(SessionContext);
  if (!context) {
    throw new Error("useSession must be used within SessionProvider.");
  }
  return context;
}
