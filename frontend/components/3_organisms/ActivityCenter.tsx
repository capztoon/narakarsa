"use client";

import { useState } from "react";
import { ArchiveRestore, ArrowDown, ArrowUp, Filter, Star, Trash2 } from "lucide-react";
import { Button, Checkbox, Select } from "@/components/1_atoms";
import { BottomDrawer, EmptyState } from "@/components/2_molecules";
import { ActivityItem } from "@/components/2_molecules/ActivityItem";
import type {
  ActivityFilter,
  ActivityKind,
  ActivityRecord,
  ActivityTab,
} from "@/lib/activity-data";
import { cn } from "@/lib/utils";

const TABS: { id: ActivityTab; label: string }[] = [
  { id: "main", label: "Utama" },
  { id: "starred", label: "Berbintang" },
  { id: "deleted", label: "Dihapus" },
];

export function ActivityCenter({
  kind,
  records,
  visibleRecords,
  filters,
  activeFilter,
  activeTab,
  selectedIds,
  selectionEnabled,
  selectionMode,
  query,
  isLoading,
  error,
  onSelectFilter,
  onSelectTab,
  onToggleSelectionMode,
  onSelectSelectionMode,
  onToggleSelected,
  onToggleSelectedStar,
  onToggleSelectedDeleted,
  onRead,
  onToggleStar,
  onToggleDeleted,
  onClearSearch,
}: {
  kind: ActivityKind;
  records: ActivityRecord[];
  visibleRecords: ActivityRecord[];
  filters: { value: ActivityFilter; label: string }[];
  activeFilter: ActivityFilter;
  activeTab: ActivityTab;
  selectedIds: string[];
  selectionEnabled: boolean;
  selectionMode: "individual" | "all";
  query: string;
  isLoading: boolean;
  error: string;
  onSelectFilter: (filter: ActivityFilter) => void;
  onSelectTab: (tab: ActivityTab) => void;
  onToggleSelectionMode: (enabled: boolean) => void;
  onSelectSelectionMode: (mode: "individual" | "all") => void;
  onToggleSelected: (id: string) => void;
  onToggleSelectedStar: () => void;
  onToggleSelectedDeleted: () => void;
  onRead: (id: string) => void;
  onToggleStar: (id: string) => void;
  onToggleDeleted: (id: string) => void;
  onClearSearch: () => void;
}) {
  const isInbox = kind === "inbox";
  const [isFilterDrawerOpen, setIsFilterDrawerOpen] = useState(false);
  const title = isInbox ? "Kotak masuk" : "Notifikasi";
  const selectionOptions = [
    { value: "individual", label: "Pilih satuan" },
    { value: "all", label: "Pilih semua" },
  ] as const;
  const activeFilterLabel =
    activeFilter === "newest" || activeFilter === "oldest"
      ? "Semua"
      : filters.find(({ value }) => value === activeFilter)?.label ?? "Semua";
  const isOldest = activeFilter === "oldest";
  const sortLabel = isOldest ? "Terlama" : "Terbaru";

  return (
    <>
    <section aria-label={title} className="min-w-0">
        {error && (
          <p className="m-3 rounded-xl border border-danger/20 bg-danger/5 p-3 text-sm text-danger" role="alert">
            {error}
          </p>
        )}
        <div className="flex min-h-12 items-stretch border-b border-outline px-3 sm:px-4">
          <div
            className="flex min-w-0 flex-1 items-stretch gap-1 sm:gap-3"
            role="tablist"
            aria-label={`${title} folder`}
          >
            {TABS.map(({ id, label }) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={activeTab === id}
                onClick={() => onSelectTab(id)}
                className={cn(
                  "relative -mb-px flex items-center border-b-2 px-2 py-2 text-sm font-medium transition sm:px-3",
                  activeTab === id
                    ? "border-primary text-primary"
                    : "border-transparent text-on-surface-muted hover:text-on-surface",
                )}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex min-h-12 flex-wrap items-center justify-between gap-1 border-b border-outline px-3 sm:px-4">
          <div className="flex h-9 items-center">
            <Checkbox
              aria-label={
                selectionEnabled
                  ? "Nonaktifkan pemilihan pesan"
                  : "Aktifkan pemilihan pesan"
              }
              checked={selectionEnabled}
              onChange={() =>
                onToggleSelectionMode(!selectionEnabled)
              }
              className="ml-2 shrink-0"
            />
            <div className="w-9 shrink-0">
              <Select
                aria-label="Mode pemilihan pesan"
                value={selectionMode}
                options={[...selectionOptions]}
                onValueChange={onSelectSelectionMode}
                iconOnly
                underlineOnHover
                className="h-9 rounded-2xl border-0 bg-transparent p-0 text-xs hover:bg-transparent focus-visible:bg-transparent"
              />
            </div>
          </div>
          <div className="ml-auto flex items-center gap-1">
            <Button
              type="button"
              size="sm"
              variant="outlined"
              onClick={() => setIsFilterDrawerOpen(true)}
              className="h-9 whitespace-nowrap px-3"
              aria-label={`Filter ${activeFilterLabel}, urutan ${sortLabel}`}
              title={`Filter ${activeFilterLabel}, urutan ${sortLabel}`}
            >
              {activeFilterLabel}
              {isOldest ? (
                <ArrowDown className="size-4" aria-hidden="true" />
              ) : (
                <ArrowUp className="size-4" aria-hidden="true" />
              )}
            </Button>
            {selectionEnabled && (
              <>
                {selectedIds.length > 0 && (
                  <span className="mr-1 whitespace-nowrap text-xs text-on-surface-muted" aria-live="polite">
                    {selectedIds.length} dipilih
                  </span>
                )}
                <button
                  type="button"
                  aria-label="Bintangi pilihan"
                  title="Bintangi pilihan"
                  disabled={selectedIds.length === 0}
                  onClick={onToggleSelectedStar}
                  className="rounded-full p-2 text-on-surface-muted transition hover:bg-surface-high disabled:opacity-40"
                >
                  <Star className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  aria-label={activeTab === "deleted" ? "Pulihkan pilihan" : "Hapus pilihan"}
                  title={activeTab === "deleted" ? "Pulihkan pilihan" : "Hapus pilihan"}
                  disabled={selectedIds.length === 0}
                  onClick={onToggleSelectedDeleted}
                  className="rounded-full p-2 text-on-surface-muted transition hover:bg-surface-high disabled:opacity-40"
                >
                  {activeTab === "deleted" ? (
                    <ArchiveRestore className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </>
            )}
          </div>
        </div>

        {isLoading ? (
          <p className="py-8 text-center text-sm text-on-surface-muted" role="status">
            Memuat aktivitas...
          </p>
        ) : visibleRecords.length > 0 ? (
          <div>
            {visibleRecords.map((record) => (
              <ActivityItem
                key={record.id}
                record={record}
                kind={kind}
                selected={selectedIds.includes(record.id)}
                selectionEnabled={selectionEnabled}
                onToggleSelected={() => onToggleSelected(record.id)}
                onRead={() => onRead(record.id)}
                onToggleStar={() => onToggleStar(record.id)}
                onToggleDeleted={() => onToggleDeleted(record.id)}
              />
            ))}
          </div>
        ) : (
          <div className="p-3">
            <EmptyState
              title={query ? "Tidak ada hasil yang cocok" : "Belum ada aktivitas"}
              description={
                query
                  ? "Coba kata kunci lain atau hapus pencarian."
                  : "Aktivitas yang kamu cari akan muncul di sini."
              }
              actionLabel={query ? "Hapus pencarian" : undefined}
              onAction={query ? onClearSearch : undefined}
            />
          </div>
        )}
      </section>
      <BottomDrawer
        open={isFilterDrawerOpen}
        onClose={() => setIsFilterDrawerOpen(false)}
        title={`Filter ${title.toLocaleLowerCase("id")}`}
        showPrimaryExpandButton
        primaryContent={
          <span className="inline-flex items-center gap-2 rounded-full bg-tonal px-3 py-2 text-sm font-medium text-on-tonal">
            <Filter className="size-4" aria-hidden="true" />
            {filters.find(({ value }) => value === activeFilter)?.label ?? "Semua"}
          </span>
        }
      >
        <div className="space-y-6">
          <fieldset>
            <legend className="mb-2 text-sm font-semibold text-on-surface">Status</legend>
            <div className="flex flex-wrap gap-2">
              {filters
                .filter(({ value }) => ["all", "unread", "read"].includes(value))
                .map(({ value, label }) => (
                  <FilterOption
                    key={value}
                    label={label}
                    selected={activeFilter === value}
                    onClick={() => onSelectFilter(value)}
                  />
                ))}
            </div>
          </fieldset>
          {filters.some(({ value }) => ["system", "following"].includes(value)) && (
            <fieldset>
              <legend className="mb-2 text-sm font-semibold text-on-surface">Jenis aktivitas</legend>
              <div className="flex flex-wrap gap-2">
                {filters
                  .filter(({ value }) => ["system", "following"].includes(value))
                  .map(({ value, label }) => (
                    <FilterOption
                      key={value}
                      label={label}
                      selected={activeFilter === value}
                      onClick={() => onSelectFilter(value)}
                    />
                  ))}
              </div>
            </fieldset>
          )}
          {filters.some(({ value }) => ["newest", "oldest"].includes(value)) && (
            <fieldset>
              <legend className="mb-2 text-sm font-semibold text-on-surface">Urutan waktu</legend>
              <div className="flex flex-wrap gap-2">
                {filters
                  .filter(({ value }) => ["newest", "oldest"].includes(value))
                  .map(({ value, label }) => (
                    <FilterOption
                      key={value}
                      label={label}
                      selected={activeFilter === value}
                      onClick={() => onSelectFilter(value)}
                    />
                  ))}
              </div>
            </fieldset>
          )}
        </div>
      </BottomDrawer>
      <span className="sr-only">{records.length} aktivitas</span>
    </>
  );
}

function FilterOption({
  label,
  selected,
  onClick,
}: {
  label: string;
  selected: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={cn(
        "rounded-full border px-4 py-2 text-sm transition",
        selected
          ? "border-primary bg-tonal font-medium text-on-tonal"
          : "border-outline text-on-surface-muted hover:bg-surface",
      )}
    >
      {label}
    </button>
  );
}
