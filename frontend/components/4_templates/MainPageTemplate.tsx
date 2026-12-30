"use client";

import { Suspense, useEffect, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { ScrollArea } from "@/components/1_atoms";
import { Navbar } from "@/components/3_organisms";
import { useSession } from "./SessionContext";
import { GlobalSearchProvider } from "./GlobalSearchContext";
import { PageTransition } from "./PageTransition";

interface MainPageTemplateProps {
  children: ReactNode;
}

export function MainPageTemplate({ children }: MainPageTemplateProps) {
  const { user, isLoading } = useSession();
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    if (!isLoading && !user && pathname !== "/") {
      router.replace("/");
    }
  }, [isLoading, pathname, router, user]);

  const isHidden = isLoading || (!user && pathname !== "/");

  return (
    <GlobalSearchProvider>
      <ScrollArea className="h-dvh bg-white">
        <div
          aria-busy={isLoading}
          aria-hidden={isHidden}
          className="min-h-full bg-white pb-24 lg:pb-12"
          style={{ visibility: isHidden ? "hidden" : "visible" }}
        >
          <Suspense
            fallback={
              <div
                aria-hidden="true"
                className="h-[72px] border-b border-outline bg-white"
              />
            }
          >
            <Navbar
              userName={user?.name ?? "Sahabat Narakarsa"}
              username={user?.username ?? "sahabat"}
            />
          </Suspense>

          <main className="mx-auto box-border min-w-0 w-screen max-w-[100vw] overflow-hidden px-4 py-4 lg:w-full lg:max-w-7xl">
            <Suspense fallback={children}>
              <PageTransition>{children}</PageTransition>
            </Suspense>
          </main>
        </div>
      </ScrollArea>
    </GlobalSearchProvider>
  );
}