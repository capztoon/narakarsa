import type { ReactNode } from "react";
import { MainPageTemplate } from "@/components/4_templates";

export default function MainLayout({ children }: { children: ReactNode }) {
  return <MainPageTemplate>{children}</MainPageTemplate>;
}
