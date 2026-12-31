"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Avatar, Button, Card } from "@/components/1_atoms";
import { SubPageTemplate } from "@/components/4_templates";
import { useGlobalSearch } from "@/components/4_templates/GlobalSearchContext";
import type { ConnectionAccount } from "@/lib/connection-data";
import { getConnections, unfollowAccount } from "@/services/connection.service";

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
          <span className="block truncate text-xs text-on-surface-muted">@{account.handle}</span>
          <span className="mt-1 block truncate text-xs text-on-surface-muted">
            {account.category}
          </span>
        </span>
      </Link>
      {action}
    </Card>
  );
}

export function ConnectionsPage({ kind }: { kind: ConnectionKind }) {
  const pathname = usePathname();
  const { query, setSubPageHeader } = useGlobalSearch();
  const [state, setState] = useState<{
    kind: ConnectionKind;
    accounts: ConnectionAccount[];
    isLoading: boolean;
    error: string;
  }>({ kind, accounts: [], isLoading: true, error: "" });
  const [pendingAccountId, setPendingAccountId] = useState("");
  const term = query.trim().toLocaleLowerCase("id");
  const accounts = useMemo(
    () => (state.kind === kind ? state.accounts : []),
    [kind, state.accounts, state.kind],
  );
  const title = kind === "followers" ? "Daftar pengikut" : "Daftar following";
  const subtitle =
    kind === "followers"
      ? `${accounts.length} pengikut`
      : `Mengikuti ${accounts.length} akun`;
  const filteredAccounts = useMemo(
    () => accounts.filter((account) => matchesSearch(account, term)),
    [accounts, term],
  );

  useEffect(() => {
    const controller = new AbortController();
    getConnections(kind, controller.signal)
      .then((loadedAccounts) => {
        setState({ kind, accounts: loadedAccounts, isLoading: false, error: "" });
      })
      .catch((error: unknown) => {
        if (error instanceof Error && error.name === "AbortError") return;
        setState({
          kind,
          accounts: [],
          isLoading: false,
          error: error instanceof Error ? error.message : "Daftar koneksi belum dapat dimuat.",
        });
      });
    return () => controller.abort();
  }, [kind]);

  useEffect(() => {
    setSubPageHeader({
      pathname,
      title,
      subtitle,
      fallbackHref: "/posts",
    });
    return () => setSubPageHeader(null);
  }, [pathname, setSubPageHeader, subtitle, title]);

  async function handleUnfollow(account: ConnectionAccount) {
    setPendingAccountId(account.id);
    try {
      await unfollowAccount(account.handle);
      setState((current) => ({
        ...current,
        accounts: current.accounts.filter((item) => item.id !== account.id),
      }));
    } catch (error) {
      setState((current) => ({
        ...current,
        error: error instanceof Error ? error.message : "Akun belum dapat di-unfollow.",
      }));
    } finally {
      setPendingAccountId("");
    }
  }

  return (
    <SubPageTemplate title={title} subtitle={subtitle} fallbackHref="/posts">
      {state.kind === kind && state.error && (
        <p className="mb-4 rounded-xl border border-danger/20 bg-danger/5 p-3 text-sm text-danger" role="alert">
          {state.error}
        </p>
      )}
      {state.kind === kind && state.isLoading ? (
        <p className="py-8 text-center text-sm text-on-surface-muted" role="status">
          Memuat koneksi...
        </p>
      ) : filteredAccounts.length ? (
        <section aria-label={title} className="mt-6">
          <div className="mb-3 flex items-center justify-between border-b border-outline pb-2">
            <h2 className="text-sm font-semibold text-on-surface">
              {kind === "followers" ? "Pengikut" : "Akun yang kamu ikuti"}
            </h2>
            <span className="text-xs text-on-surface-muted">{accounts.length}</span>
          </div>
          <div className="flex w-full flex-col gap-3 lg:flex-row lg:flex-wrap">
            {filteredAccounts.map((account) => (
              <AccountCard
                key={account.id}
                account={account}
                action={
                  kind === "following" ? (
                    <Button
                      size="sm"
                      variant="outlined"
                      disabled={pendingAccountId === account.id}
                      onClick={() => void handleUnfollow(account)}
                    >
                      {pendingAccountId === account.id ? "Memproses..." : "Mengikuti"}
                    </Button>
                  ) : undefined
                }
              />
            ))}
          </div>
        </section>
      ) : (
        <p className="rounded-2xl bg-surface px-4 py-6 text-center text-sm text-on-surface-muted">
          {term
            ? "Tidak ada akun yang cocok dengan pencarian."
            : kind === "followers"
              ? "Belum ada pengikut."
              : "Kamu belum mengikuti akun lain."}
        </p>
      )}
    </SubPageTemplate>
  );
}
