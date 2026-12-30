"use client";

import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { Avatar, Badge, Card } from "../1_atoms";
import { CompactPostCard } from "../2_molecules";
import type { FeedPostData } from "../2_molecules/FeedPostCard";
import { FOLLOWERS, FOLLOWING, type ConnectionAccount } from "@/lib/connection-data";
import { POST_TOPICS, type PostTopic } from "./PostsDiscoverySidebar";

function ConnectionPreviewCard({
  title,
  href,
  accounts,
}: {
  title: string;
  href: string;
  accounts: ConnectionAccount[];
}) {
  return (
    <Card variant="outlined" className="p-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-semibold text-on-surface">{title}</h2>
        <Badge className="rounded-full">{accounts.length}</Badge>
      </div>
      <div className="mt-3 space-y-2">
        {accounts.slice(0, 3).map((account) => (
          <Link
            key={account.handle}
            href={`/@${account.handle}`}
            className="flex min-w-0 items-center gap-2 rounded-xl p-1 transition hover:bg-surface-high"
          >
            <Avatar name={account.name} size="sm" />
            <span className="min-w-0">
              <span className="block truncate text-xs font-medium text-on-surface">
                {account.name}
              </span>
              <span className="block truncate text-[11px] text-on-surface-muted">
                @{account.handle}
              </span>
            </span>
          </Link>
        ))}
      </div>
      <Link
        href={href}
        className="mt-3 inline-flex w-full items-center justify-end gap-1 border-t border-outline pt-3 text-xs font-semibold text-primary hover:underline"
      >
        Lihat Semua
        <ArrowRight className="size-3.5" aria-hidden="true" />
      </Link>
    </Card>
  );
}

export function PostsCommunitySidebar({
  posts,
  onTopicChange,
  recentlyViewedPosts,
}: {
  posts: FeedPostData[];
  onTopicChange: (topic: PostTopic) => void;
  recentlyViewedPosts: FeedPostData[];
}) {
  const topicCounts = posts.reduce((counts, post) => {
    counts.set(post.category, (counts.get(post.category) ?? 0) + 1);
    return counts;
  }, new Map<string, number>());
  const popularTopics: { topic: PostTopic; count: number }[] = [];

  for (const [label, count] of topicCounts) {
    const topic = POST_TOPICS.find(({ value }) => value === label)?.value;
    if (topic) popularTopics.push({ topic, count });
  }

  popularTopics.sort((first, second) => second.count - first.count);

  return (
    <aside className="hidden min-w-0 lg:block" aria-label="Sorotan komunitas">
      <div className="space-y-4 lg:sticky lg:top-32">
        <Card variant="outlined" className="p-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-on-surface">Topik populer</h2>
            <ArrowUpRight className="h-4 w-4 text-on-surface-muted" aria-hidden="true" />
          </div>
          <div className="mt-3 space-y-2">
            {popularTopics.slice(0, 4).map(({ topic, count }) => (
              <button
                key={topic}
                type="button"
                onClick={() => onTopicChange(topic)}
                className="flex w-full items-center justify-between gap-2 rounded-xl px-2 py-2 text-left transition hover:bg-surface-high"
              >
                <span className="truncate text-xs font-medium text-on-surface">{topic}</span>
                <Badge className="rounded-full">{count}</Badge>
              </button>
            ))}
          </div>
        </Card>

        <ConnectionPreviewCard
          title="Pengikut"
          href="/followers"
          accounts={FOLLOWERS}
        />
        <ConnectionPreviewCard
          title="Mengikuti"
          href="/following"
          accounts={FOLLOWING}
        />

        <section aria-labelledby="recent-posts-heading">
          <h2
            id="recent-posts-heading"
            className="mb-3 text-sm font-semibold text-on-surface"
          >
            Terakhir dilihat
          </h2>
          {recentlyViewedPosts.length ? (
            <div className="space-y-2">
              {recentlyViewedPosts.map((post) => (
              <CompactPostCard
                key={post.id}
                id={post.id}
                author={post.author}
                handle={post.handle}
                createdAt={post.createdAt}
                category={post.category}
                isPromotion={post.isPromotion}
                body={post.body}
                likes={post.likes}
                dislikes={post.dislikes ?? 0}
                comments={post.comments}
                imageCount={post.imageCount}
              />
              ))}
            </div>
          ) : (
            <p className="rounded-2xl bg-surface px-4 py-5 text-xs leading-5 text-on-surface-muted">
              Postingan yang kamu buka akan muncul di sini.
            </p>
          )}
        </section>
      </div>
    </aside>
  );
}
