"use client";

import { useEffect, useMemo, useState } from "react";
import { SubPageTemplate } from "@/components/4_templates";
import { ActivityCenter } from "@/components/3_organisms/ActivityCenter";
import { useGlobalSearch } from "@/components/4_templates/GlobalSearchContext";
import {
  INBOX_FILTERS,
  NOTIFICATION_FILTERS,
  type ActivityFilter,
  type ActivityKind,
  type ActivityRecord,
  type ActivityTab,
} from "@/lib/activity-data";
import { getActivityRecords, updateActivityRecord } from "@/services/activity.service";

type SelectionMode = "individual" | "all";

export function ActivityPage({ kind }: { kind: ActivityKind }) {
  const isInbox = kind === "inbox";
  const title = isInbox ? "Kotak masuk" : "Notifikasi";
  const filters = isInbox ? INBOX_FILTERS : NOTIFICATION_FILTERS;
  const { query, setQuery } = useGlobalSearch();
  const [state, setState] = useState<{
    kind: ActivityKind;
    records: ActivityRecord[];
    isLoading: boolean;
    error: string;
  }>({ kind, records: [], isLoading: true, error: "" });
  const [activeTab, setActiveTab] = useState<ActivityTab>("main");
  const [activeFilter, setActiveFilter] = useState<ActivityFilter>("all");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [selectionEnabled, setSelectionEnabled] = useState(false);
  const [selectionMode, setSelectionMode] = useState<SelectionMode>("individual");
  const records = useMemo(
    () => (state.kind === kind ? state.records : []),
    [kind, state.kind, state.records],
  );
  const isLoading = state.kind !== kind || state.isLoading;
  const error = state.kind === kind ? state.error : "";

  useEffect(() => {
    const controller = new AbortController();
    getActivityRecords(kind, controller.signal)
      .then((loadedRecords) => {
        setState({ kind, records: loadedRecords, isLoading: false, error: "" });
      })
      .catch((loadError: unknown) => {
        if (loadError instanceof Error && loadError.name === "AbortError") return;
        setState({
          kind,
          records: [],
          isLoading: false,
          error: loadError instanceof Error ? loadError.message : "Aktivitas gagal dimuat.",
        });
      });
    return () => controller.abort();
  }, [kind]);

  const unreadCount = records.filter((record) => record.unread && !record.deleted).length;
  const subtitle = isInbox
    ? `${unreadCount} percakapan belum dibaca`
    : `${unreadCount} notifikasi belum dibaca`;

  const visibleRecords = useMemo(() => {
    const term = query.trim().toLocaleLowerCase("id");
    let result = records.filter((record) => {
      if (activeTab === "deleted" ? !record.deleted : record.deleted) return false;
      if (activeTab === "starred" && !record.starred) return false;
      if (activeFilter === "unread" && !record.unread) return false;
      if (activeFilter === "read" && record.unread) return false;
      if (activeFilter === "system" && !record.system) return false;
      if (activeFilter === "following" && !record.following) return false;
      return !term || `${record.title} ${record.detail}`.toLocaleLowerCase("id").includes(term);
    });

    if (activeFilter === "oldest") result = [...result].reverse();
    return result;
  }, [activeFilter, activeTab, query, records]);

  async function mutateRecord(
    id: string,
    action: "read" | "starred" | "deleted",
    value?: boolean,
  ) {
    try {
      await updateActivityRecord(kind, id, action, value);
      setState((current) => ({
        ...current,
        records: current.records.map((record) =>
          record.id === id
            ? {
                ...record,
                ...(action === "read"
                  ? { unread: false }
                  : action === "starred"
                    ? { starred: value ?? false }
                    : { deleted: value ?? false }),
              }
            : record,
        ),
        error: "",
      }));
    } catch (updateError) {
      setState((current) => ({
        ...current,
        error:
          updateError instanceof Error
            ? updateError.message
            : "Perubahan aktivitas gagal disimpan.",
      }));
    }
  }

  async function mutateSelected(action: "starred" | "deleted", value: boolean) {
    const selectedRecords = records.filter((record) => selectedIds.includes(record.id));
    try {
      await Promise.all(
        selectedRecords.map((record) =>
          updateActivityRecord(kind, record.id, action, value),
        ),
      );
      const selected = new Set(selectedIds);
      setState((current) => ({
        ...current,
        records: current.records.map((record) =>
          selected.has(record.id)
            ? action === "starred"
              ? { ...record, starred: value }
              : { ...record, deleted: value }
            : record,
        ),
        error: "",
      }));
      setSelectedIds([]);
      setSelectionMode("individual");
    } catch (updateError) {
      setState((current) => ({
        ...current,
        error:
          updateError instanceof Error
            ? updateError.message
            : "Perubahan aktivitas gagal disimpan.",
      }));
      getActivityRecords(kind)
        .then((loadedRecords) => {
          setState((current) => ({ ...current, records: loadedRecords }));
        })
        .catch((reloadError: unknown) => {
          setState((current) => ({
            ...current,
            error:
              reloadError instanceof Error
                ? reloadError.message
                : "Aktivitas belum dapat disegarkan.",
          }));
        });
    }
  }

  return (
    <SubPageTemplate title={title} subtitle={subtitle} fallbackHref="/">
      <ActivityCenter
        kind={kind}
        records={records}
        visibleRecords={visibleRecords}
        filters={filters}
        activeFilter={activeFilter}
        activeTab={activeTab}
        selectedIds={selectedIds}
        selectionEnabled={selectionEnabled}
        selectionMode={selectionMode}
        query={query}
        isLoading={isLoading}
        error={error}
        onSelectFilter={(filter) => {
          setActiveFilter(filter);
          setSelectedIds([]);
          setSelectionMode("individual");
        }}
        onSelectTab={(tab) => {
          setActiveTab(tab);
          setSelectedIds([]);
          setSelectionMode("individual");
        }}
        onToggleSelectionMode={(enabled) => {
          setSelectionEnabled(enabled);
          setSelectionMode("individual");
          setSelectedIds([]);
        }}
        onSelectSelectionMode={(mode) => {
          setSelectionEnabled(true);
          setSelectionMode(mode);
          setSelectedIds(mode === "all" ? visibleRecords.map((record) => record.id) : []);
        }}
        onToggleSelected={(id) => {
          setSelectionMode("individual");
          setSelectedIds((current) =>
            current.includes(id)
              ? current.filter((selectedId) => selectedId !== id)
              : [...current, id],
          );
        }}
        onToggleSelectedStar={() => {
          const shouldStar = selectedIds.some(
            (id) => !records.find((record) => record.id === id)?.starred,
          );
          void mutateSelected("starred", shouldStar);
        }}
        onToggleSelectedDeleted={() =>
          void mutateSelected("deleted", activeTab === "deleted" ? false : true)
        }
        onRead={(id) => void mutateRecord(id, "read")}
        onToggleStar={(id) => {
          const record = records.find((item) => item.id === id);
          if (record) void mutateRecord(id, "starred", !record.starred);
        }}
        onToggleDeleted={(id) => {
          const record = records.find((item) => item.id === id);
          if (record) {
            void mutateRecord(id, "deleted", !record.deleted);
            setSelectedIds((current) => current.filter((selectedId) => selectedId !== id));
            setSelectionMode("individual");
          }
        }}
        onClearSearch={() => setQuery("")}
      />
    </SubPageTemplate>
  );
}
