"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import {
  ArrowLeft,
  Bell,
  Home,
  Inbox,
  Newspaper,
  Search,
  ShoppingBag,
  User,
  UserRoundCheck,
  UserRoundPlus,
  Wrench,
} from "lucide-react";
import { Greeting, SearchBar } from "../2_molecules";
import { useGlobalSearch } from "../4_templates/GlobalSearchContext";
import { useSession } from "../4_templates/SessionContext";
import { cn } from "@/lib/utils";
import { WelcomeNavbar } from "./WelcomeNavbar";

interface NavbarProps {
  userName: string;
  avatarUrl?: string | null;
}

const NAV_ITEMS = [
  { name: "Home", href: "/", icon: Home },
  { name: "Posts", href: "/posts", icon: Newspaper },
  { name: "Orders", href: "/orders", icon: ShoppingBag },
  { name: "Tools", href: "/tools", icon: Wrench },
];

export function Navbar({ userName, avatarUrl }: NavbarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const { user: sessionUser, isLoading } = useSession();
  const { query, setQuery, subPageHeader } = useGlobalSearch();
  if (isLoading) return null;
  if (!sessionUser) return <WelcomeNavbar />;

  const isActivityPage = pathname === "/notification" || pathname === "/inbox";
  const isOrderFlowPage = pathname.startsWith("/orders/new-order/");
  const isConnectionsPage = pathname === "/followers" || pathname === "/following";
  const isPublicProfilePage =
    pathname.startsWith("/@") || pathname.startsWith("/%40");
  const isProfilePage =
    pathname === "/you" || pathname.startsWith("/you/") || isPublicProfilePage;
  const pageHeader =
    subPageHeader?.pathname === pathname ? subPageHeader : null;
  const isPostDetailPage = pathname === "/posts" && pageHeader !== null;
  const isSubPageHeader =
    isActivityPage ||
    isConnectionsPage ||
    isPostDetailPage ||
    isPublicProfilePage ||
    (isOrderFlowPage && pageHeader !== null) ||
    (pathname === "/you/edit" && pageHeader !== null);
  const activityTitle = pathname === "/inbox" ? "Kotak masuk" : "Notifikasi";
  const defaultPageSubtitle = isConnectionsPage
    ? "Lihat dan kelola koneksimu."
    : isPostDetailPage
      ? "Diskusi postingan dan komentar."
      : pathname === "/inbox"
        ? "Percakapan dengan pelanggan dan penyedia layanan."
        : isPublicProfilePage
          ? "Lihat profil dan aktivitas pengguna."
          : "Pembaruan penting terkait pesanan dan aktivitasmu.";
  const pageSubtitle = pageHeader?.subtitle ?? defaultPageSubtitle;

  function handleSearchSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pathname !== "/" && !isConnectionsPage && !isOrderFlowPage) router.push("/");
  }

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-outline bg-white/95 backdrop-blur">
        <div
          className={cn(
            "mx-auto flex max-w-7xl items-center justify-between px-4 pt-4 sm:px-6 lg:px-8",
            !isSearchOpen && "pb-3",
          )}
        >
          {isSubPageHeader ? (
            <div className="flex min-w-0 items-center gap-2 sm:gap-3">
              <Link
                href={pageHeader?.fallbackHref ?? "/"}
                aria-label="Kembali"
                className="shrink-0 rounded-full p-2 text-on-surface transition hover:bg-surface"
              >
                <ArrowLeft className="h-5 w-5" aria-hidden="true" />
              </Link>
              <Greeting
                title={
                  pageHeader?.title ??
                  (isActivityPage
                    ? activityTitle
                    : isPublicProfilePage
                      ? "Profil"
                      : "Detail postingan")
                }
                subtitle={pageSubtitle}
                showAvatar={false}
              />
            </div>
          ) : (
            <Greeting
              title="Selamat Pagi"
              subtitle={sessionUser?.name ?? userName}
              avatarUrl={avatarUrl}
            />
          )}

          {!isSubPageHeader && (
            <nav className="hidden items-center gap-1.5 lg:flex">
              {NAV_ITEMS.map(({ name, href, icon: Icon }) => {
                const isActive = pathname === href;
                return (
                  <Link
                    key={name}
                    href={href}
                    className={cn(
                      "flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition-colors",
                      isActive
                        ? "bg-tonal text-on-tonal"
                        : "text-on-surface-muted hover:bg-surface"
                    )}
                  >
                    <Icon className="h-4 w-4" />
                    {name}
                  </Link>
                );
              })}
            </nav>
          )}

          <div className="flex shrink-0 items-center gap-1 text-on-surface-muted sm:gap-2">
            <button
              type="button"
              aria-label={isSearchOpen ? "Tutup pencarian" : "Buka pencarian"}
              aria-expanded={isSearchOpen}
              onClick={() => setIsSearchOpen((open) => !open)}
              className={cn(
                "cursor-pointer rounded-full p-2 transition",
                isSearchOpen
                  ? "bg-tonal text-on-tonal hover:bg-tonal"
                  : "hover:bg-surface",
              )}
            >
              <Search className="h-5 w-5" aria-hidden="true" />
            </button>

            {isConnectionsPage && (
              <nav className="flex items-center gap-1" aria-label="Daftar koneksi">
                <Link
                  href="/followers"
                  aria-label="Followers"
                  aria-current={pathname === "/followers" ? "page" : undefined}
                  className={cn(
                    "inline-flex h-9 w-9 items-center justify-center rounded-full text-black transition hover:bg-surface",
                    pathname === "/followers" && "bg-tonal text-on-tonal hover:bg-tonal",
                  )}
                >
                  <UserRoundCheck className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link
                  href="/following"
                  aria-label="Following"
                  aria-current={pathname === "/following" ? "page" : undefined}
                  className={cn(
                    "inline-flex h-9 w-9 items-center justify-center rounded-full text-black transition hover:bg-surface",
                    pathname === "/following" && "bg-tonal text-on-tonal hover:bg-tonal",
                  )}
                >
                  <UserRoundPlus className="h-4 w-4" aria-hidden="true" />
                </Link>
              </nav>
            )}

            {!isSubPageHeader && (
              <Link
                href="/you"
                aria-current={isProfilePage ? "page" : undefined}
                className={cn(
                  "hidden items-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition-colors lg:flex",
                  isProfilePage
                    ? "bg-tonal text-on-tonal"
                    : "text-on-surface-muted hover:bg-surface",
                )}
              >
                <User className="h-4 w-4" />
                You
              </Link>
            )}

            {!isSubPageHeader && (
              <>
                <Link
                  href="/notification"
                  aria-label="Notifikasi"
                  aria-current={pathname === "/notification" ? "page" : undefined}
                  className={cn(
                    "relative rounded-full p-2 transition hover:bg-surface",
                    pathname === "/notification" && "bg-tonal text-on-tonal",
                  )}
                >
                  <Bell className="h-5 w-5" />
                  <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-primary" />
                </Link>

                <Link
                  href="/inbox"
                  aria-label="Kotak masuk"
                  aria-current={pathname === "/inbox" ? "page" : undefined}
                  className={cn(
                    "relative rounded-full p-2 transition hover:bg-surface",
                    pathname === "/inbox" && "bg-tonal text-on-tonal",
                  )}
                >
                  <Inbox className="h-5 w-5" />
                  <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-primary" />
                </Link>
              </>
            )}

          </div>
        </div>

        {isSearchOpen && (
          <div className="mx-auto max-w-7xl px-4 pb-3 pt-3 sm:px-6 lg:px-8">
            <form onSubmit={handleSearchSubmit} role="search">
              <SearchBar
                value={query}
                onChange={setQuery}
                placeholder={
                  isOrderFlowPage
                    ? "Cari vendor berdasarkan nama atau kategori..."
                    : "Cari pesanan, kategori, postingan, atau tools..."
                }
                autoFocus
              />
            </form>
          </div>
        )}
      </header>

      {!isSubPageHeader && (
      <nav className="fixed bottom-0 left-0 right-0 z-40 flex items-center justify-around border-t border-outline bg-surface/95 py-2 backdrop-blur lg:hidden">
        {[...NAV_ITEMS, { name: "You", href: "/you", icon: User }].map(
          ({ name, href, icon: Icon }) => {
            const isActive = name === "You" ? isProfilePage : pathname === href;
            return (
              <Link
                key={name}
                href={href}
                aria-current={isActive ? "page" : undefined}
                className="flex flex-col items-center gap-1"
              >
                <div
                  className={cn(
                    "rounded-full px-4 py-1 transition-colors",
                    isActive ? "bg-tonal text-on-tonal" : "text-on-surface-muted"
                  )}
                >
                  <Icon className="h-5 w-5" />
                </div>
                <span className="text-[11px] font-medium text-on-surface">{name}</span>
              </Link>
            );
          },
        )}
      </nav>
      )}
    </>
  );
}