"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Check, X } from "lucide-react";
import { Avatar, Button, Card } from "@/components/1_atoms";
import { SubPageTemplate } from "@/components/4_templates";
import { useGlobalSearch } from "@/components/4_templates/GlobalSearchContext";
import {
  FOLLOWERS,
  FOLLOWING,
  NEW_FOLLOWERS,
  type ConnectionAccount,
} from "@/lib/connection-data";

type ConnectionKind = "followers" | "following";

function matchesSearch(account: ConnectionAccount, term: string) {
  return `${account.name} ${account.handle} ${account.category}`
    .toLocaleLowerCase("id")
    .includes(term);
}

function AccountCard({
  account,
  action,
}: {
  account: ConnectionAccount;
  action?: ReactNode;
}) {
  return (
    <Card
      variant="outlined"
      className="flex w-full min-w-0 items-center gap-3 p-3 lg:w-[calc(50%-0.375rem)]"
    >
      <Link
        href={`/@${account.handle}`}
        className="flex min-w-0 flex-1 items-center gap-3 rounded-xl focus-visible:outline-2 focus-visible:outline-primary"
      >
        <Avatar name={account.name} size="md" />
        <span className="min-w-0">
          <span className="block truncate text-sm font-semibold text-on-surface">
            {account.name}
          </span>
          <span className="block truncate text-xs text-on-surface-muted">
            @{account.handle}
          </span>
          <span className="mt-1 block truncate text-xs text-on-surface-muted">
            {account.category}
          </span>
        </span>
      </Link>
      {action}
    </Card>
  );
}

function AccountSection({
  title,
  accounts,
  emptyMessage,
  renderAction,
}: {
  title: string;
  accounts: ConnectionAccount[];
  emptyMessage: string;
  renderAction?: (account: ConnectionAccount) => ReactNode;
}) {
  return (
    <section aria-label={title} className="mt-6">
      <div className="mb-3 flex items-center justify-between border-b border-outline pb-2">
        <h2 className="text-sm font-semibold text-on-surface">{title}</h2>
        <span className="text-xs text-on-surface-muted">{accounts.length}</span>
      </div>
      {accounts.length ? (
        <div className="flex w-full flex-col gap-3 lg:flex-row lg:flex-wrap">
          {accounts.map((account) => (
            <AccountCard
              key={account.handle}
              account={account}
              action={renderAction?.(account)}
            />
          ))}
        </div>
      ) : (
        <p className="rounded-2xl bg-surface px-4 py-6 text-center text-sm text-on-surface-muted">
          {emptyMessage}
        </p>
      )}
    </section>
  );
}

export function ConnectionsPage({ kind }: { kind: ConnectionKind }) {
  const isFollowersPage = kind === "followers";
  const pathname = usePathname();
  const { query, setSubPageHeader } = useGlobalSearch();
  const [followers, setFollowers] = useState(FOLLOWERS);
  const [newFollowers, setNewFollowers] = useState(NEW_FOLLOWERS);
  const [following, setFollowing] = useState(FOLLOWING);
  const term = query.trim().toLocaleLowerCase("id");
  const filteredFollowers = useMemo(
    () => followers.filter((account) => matchesSearch(account, term)),
    [followers, term],
  );
  const filteredNewFollowers = useMemo(
    () => newFollowers.filter((account) => matchesSearch(account, term)),
    [newFollowers, term],
  );
  const filteredFollowing = useMemo(
    () => following.filter((account) => matchesSearch(account, term)),
    [following, term],
  );

  const title = isFollowersPage ? "Daftar pengikut" : "Daftar following";
  const subtitle = isFollowersPage
    ? `${followers.length} pengikut${newFollowers.length ? ` · ${newFollowers.length} permintaan baru` : ""}`
    : `Mengikuti ${following.length} akun`;

  useEffect(() => {
    setSubPageHeader({
      pathname,
      title,
      subtitle,
      fallbackHref: "/posts",
    });
    return () => setSubPageHeader(null);
  }, [pathname, setSubPageHeader, subtitle, title]);

  function acceptFollower(account: ConnectionAccount) {
    setNewFollowers((current) => current.filter((item) => item.handle !== account.handle));
    setFollowers((current) =>
      current.some((item) => item.handle === account.handle)
        ? current
        : [...current, account],
    );
  }

  function removeNewFollower(account: ConnectionAccount) {
    setNewFollowers((current) => current.filter((item) => item.handle !== account.handle));
  }

  return (
    <SubPageTemplate title={title} subtitle={subtitle} fallbackHref="/posts">
      {isFollowersPage ? (
        <>
          <AccountSection
            title="Pengikut baru · perlu persetujuan"
            accounts={filteredNewFollowers}
            emptyMessage={term ? "Tidak ada permintaan yang cocok." : "Tidak ada permintaan pengikut baru."}
            renderAction={(account) => (
              <div className="flex shrink-0 items-center gap-1">
                <Button
                  size="icon"
                  aria-label={`Terima ${account.name}`}
                  className="h-9 w-9"
                  onClick={() => acceptFollower(account)}
                >
                  <Check className="h-4 w-4" aria-hidden="true" />
                </Button>
                <Button
                  size="icon"
                  variant="text"
                  className="h-9 w-9 text-on-surface-muted"
                  aria-label={`Tolak ${account.name}`}
                  onClick={() => removeNewFollower(account)}
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </Button>
              </div>
            )}
          />
          <AccountSection
            title="Pengikut"
            accounts={filteredFollowers}
            emptyMessage={term ? "Tidak ada pengikut yang cocok." : "Belum ada pengikut."}
          />
        </>
      ) : (
        <AccountSection
          title="Akun yang kamu ikuti"
          accounts={filteredFollowing}
          emptyMessage={term ? "Tidak ada akun yang cocok." : "Kamu belum mengikuti akun lain."}
          renderAction={(account) => (
            <Button
              size="sm"
              variant="outlined"
              onClick={() =>
                setFollowing((current) =>
                  current.filter((item) => item.handle !== account.handle),
                )
              }
            >
              Mengikuti
            </Button>
          )}
        />
      )}
    </SubPageTemplate>
  );
}
