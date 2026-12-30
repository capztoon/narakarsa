import { ArchiveRestore, Star, Trash2 } from "lucide-react";
import { Avatar, Checkbox } from "@/components/1_atoms";
import type { ActivityKind, ActivityRecord } from "@/lib/activity-data";
import { cn } from "@/lib/utils";

export function ActivityItem({
  record,
  kind,
  selected,
  selectionEnabled,
  onToggleSelected,
  onRead,
  onToggleStar,
  onToggleDeleted,
}: {
  record: ActivityRecord;
  kind: ActivityKind;
  selected: boolean;
  selectionEnabled: boolean;
  onToggleSelected: () => void;
  onRead: () => void;
  onToggleStar: () => void;
  onToggleDeleted: () => void;
}) {
  return (
    <article
      className={cn(
        "group flex min-w-0 items-center gap-2 border-b border-outline px-3 py-2.5 sm:gap-3 sm:px-4",
        record.unread ? "bg-tonal/35" : "bg-white",
      )}
    >
      {selectionEnabled && (
        <Checkbox
          aria-label={`Pilih ${kind === "inbox" ? "percakapan dengan" : "notifikasi"} ${record.title}`}
          checked={selected}
          onChange={onToggleSelected}
          className="ml-2 shrink-0"
        />
      )}
      {kind === "inbox" && <Avatar name={record.title} size="sm" />}
      <button
        type="button"
        onClick={onRead}
        className="grid min-w-0 flex-1 grid-cols-[minmax(0,0.85fr)_minmax(0,1.4fr)_auto] items-center gap-2 text-left sm:gap-4"
      >
        <strong
          className={cn(
            "truncate text-xs text-on-surface sm:text-sm",
            record.unread ? "font-semibold" : "font-medium",
          )}
        >
          {record.title}
        </strong>
        <span className="truncate text-xs text-on-surface-muted sm:text-sm">
          {record.detail}
        </span>
        <time className="whitespace-nowrap text-[11px] text-on-surface-muted sm:text-xs">
          {record.time}
        </time>
      </button>
      <div className="flex shrink-0 items-center gap-0.5">
        <button
          type="button"
          aria-label={record.starred ? `Hapus bintang ${record.title}` : `Bintangi ${record.title}`}
          aria-pressed={record.starred}
          onClick={onToggleStar}
          className={cn(
            "rounded-full p-2 text-on-surface-muted transition hover:bg-surface-high hover:text-primary",
            record.starred && "text-primary",
          )}
        >
          <Star className={cn("h-4 w-4", record.starred && "fill-current")} aria-hidden="true" />
        </button>
        <button
          type="button"
          aria-label={
            record.deleted
              ? `Pulihkan ${kind === "inbox" ? "percakapan dengan" : "notifikasi"} ${record.title}`
              : `Hapus ${kind === "inbox" ? "percakapan dengan" : "notifikasi"} ${record.title}`
          }
          title={record.deleted ? "Pulihkan" : "Hapus"}
          onClick={onToggleDeleted}
          className="rounded-full p-2 text-on-surface-muted transition hover:bg-danger-container/50 hover:text-danger"
        >
          {record.deleted ? (
            <ArchiveRestore className="h-4 w-4" aria-hidden="true" />
          ) : (
            <Trash2 className="h-4 w-4" aria-hidden="true" />
          )}
        </button>
      </div>
    </article>
  );
}
