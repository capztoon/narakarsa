"use client";

import Link from "next/link";
import { UserRoundCheck, UserRoundPlus } from "lucide-react";
import { Card } from "../1_atoms";

export const POST_TOPICS = [
  { value: "Semua", label: "Semua" },
  { value: "Populer", label: "Populer" },
  { value: "Terdekat", label: "Terdekat" },
  { value: "Promo", label: "Promo" },
  { value: "Pernikahan", label: "Pernikahan" },
  { value: "Ulang tahun", label: "Ulang tahun" },
  { value: "Dekorasi", label: "Dekorasi" },
  { value: "Katering", label: "Katering" },
  { value: "Fotografi", label: "Fotografi" },
  { value: "Musik & hiburan", label: "Musik & hiburan" },
] as const;

export type PostTopic = (typeof POST_TOPICS)[number]["value"];

export function MobileConnectionsMenu() {
  return (
    <nav
      aria-label="Daftar koneksi"
      className="inline-flex h-10 shrink-0 items-center gap-1 rounded-xl border border-outline bg-white p-1 shadow-sm lg:hidden"
    >
      <Link
        href="/followers"
        aria-label="Lihat daftar pengikut"
        className="grid size-8 place-items-center rounded-lg text-on-surface-muted transition hover:bg-surface-high hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
      >
        <UserRoundCheck className="h-4 w-4" aria-hidden="true" />
      </Link>
      <Link
        href="/following"
        aria-label="Lihat daftar akun yang diikuti"
        className="grid size-8 place-items-center rounded-lg text-on-surface-muted transition hover:bg-surface-high hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
      >
        <UserRoundPlus className="h-4 w-4" aria-hidden="true" />
      </Link>
    </nav>
  );
}

export function PostsDiscoverySidebar({
  activeTopic,
  onTopicChange,
}: {
  activeTopic: PostTopic;
  onTopicChange: (topic: PostTopic) => void;
}) {
  return (
    <aside className="hidden min-w-0 lg:block" aria-label="Jelajahi postingan">
      <div className="space-y-4 lg:sticky lg:top-32">
        <Card variant="outlined" className="p-4">
          <h2 className="text-sm font-semibold text-on-surface">Jelajahi</h2>
          <div className="mt-3 space-y-1">
            {POST_TOPICS.map((topic) => (
              <button
                key={topic.value}
                type="button"
                aria-pressed={activeTopic === topic.value}
                onClick={() => onTopicChange(topic.value)}
                className={`flex w-full items-center rounded-full px-3 py-2 text-left text-sm transition ${
                  activeTopic === topic.value
                    ? "bg-tonal font-medium text-on-tonal"
                    : "text-on-surface-muted hover:bg-surface-high hover:text-on-surface"
                }`}
              >
                {topic.label}
              </button>
            ))}
          </div>
        </Card>

      </div>
    </aside>
  );
}
