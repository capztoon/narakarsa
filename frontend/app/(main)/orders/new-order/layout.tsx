import type { ReactNode } from "react";
import { OrderDraftProvider } from "@/components/4_templates/OrderDraftContext";

export default function NewOrderLayout({ children }: { children: ReactNode }) {
  return <OrderDraftProvider>{children}</OrderDraftProvider>;
}
