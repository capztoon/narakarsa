"use client";

import {
  createContext,
  useContext,
  useState,
  type Dispatch,
  type ReactNode,
  type SetStateAction,
} from "react";
import { INITIAL_ORDER_DRAFT, type OrderDraft } from "@/lib/order-workflow";

interface OrderDraftContextValue {
  draft: OrderDraft;
  setDraft: Dispatch<SetStateAction<OrderDraft>>;
  resetDraft: () => void;
  isRestored: boolean;
}

const OrderDraftContext = createContext<OrderDraftContextValue | null>(null);

export function OrderDraftProvider({ children }: { children: ReactNode }) {
  const [draft, setDraft] = useState(INITIAL_ORDER_DRAFT);

  function resetDraft() {
    setDraft(INITIAL_ORDER_DRAFT);
  }

  return (
    <OrderDraftContext.Provider value={{ draft, setDraft, resetDraft, isRestored: true }}>
      {children}
    </OrderDraftContext.Provider>
  );
}

export function useOrderDraft() {
  const context = useContext(OrderDraftContext);
  if (!context) {
    throw new Error("useOrderDraft must be used within OrderDraftProvider.");
  }
  return context;
}
