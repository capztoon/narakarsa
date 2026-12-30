"use client";

import { useEffect, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { useGlobalSearch } from "./GlobalSearchContext";

interface SubPageTemplateProps {
  title: string;
  subtitle?: string;
  rightAction?: ReactNode;
  fallbackHref?: string;
  children: ReactNode;
}

export function SubPageTemplate({
  title,
  subtitle,
  rightAction,
  fallbackHref = "/",
  children,
}: SubPageTemplateProps) {
  const pathname = usePathname();
  const { setSubPageHeader } = useGlobalSearch();

  useEffect(() => {
    setSubPageHeader({ pathname, title, subtitle, fallbackHref });
    return () => setSubPageHeader(null);
  }, [fallbackHref, pathname, setSubPageHeader, subtitle, title]);

  return (
    <>
      {rightAction && <div className="mb-3 flex justify-end">{rightAction}</div>}
      {children}
    </>
  );
}