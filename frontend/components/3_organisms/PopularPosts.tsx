"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, LoaderCircle } from "lucide-react";
import { CompactPostCard, EmptyState } from "../2_molecules";
import type { FeedPostData } from "../2_molecules/FeedPostCard";
import { getPosts } from "@/services/post.service";

export function PopularPosts({ query = "" }: { query?: string }) {
  const [state, setState] = useState<{
    isLoading: boolean;
    posts: FeedPostData[];
    error: string;
  }>({ isLoading: true, posts: [], error: "" });
  const searchTerm = query.trim().toLocaleLowerCase("id");
  const posts = state.posts.filter(({ category, body, author, handle }) =>
    `${category} ${body} ${author} ${handle}`.toLocaleLowerCase("id").includes(searchTerm),
  );

  useEffect(() => {
    const controller = new AbortController();
    getPosts({ sort: "popular" }, controller.signal)
      .then((loadedPosts) => {
        setState({ isLoading: false, posts: loadedPosts.slice(0, 3), error: "" });
      })
      .catch((error: unknown) => {
        if (error instanceof Error && error.name === "AbortError") return;
        setState({
          isLoading: false,
          posts: [],
          error: error instanceof Error ? error.message : "Postingan populer belum dapat dimuat.",
        });
      });
    return () => controller.abort();
  }, []);

  return (
    <section aria-labelledby="popular-posts-heading">
      <div className="mb-3 flex items-end justify-between gap-4">
        <h2
          className="text-lg font-semibold tracking-tight text-[#202124]"
          id="popular-posts-heading"
        >
          Postingan populer
        </h2>
        <Link
          className="inline-flex shrink-0 items-center gap-1 text-sm font-medium text-[#0b57d0] hover:underline"
          href="/posts"
        >
          Lihat semua <ArrowUpRight className="h-4 w-4" />
        </Link>
      </div>

      {state.isLoading ? (
        <div className="flex items-center justify-center gap-2 py-8 text-sm text-on-surface-muted" role="status">
          <LoaderCircle className="size-5 animate-spin" aria-hidden="true" />
          Memuat postingan...
        </div>
      ) : state.error ? (
        <EmptyState title="Postingan belum dapat dimuat" description={state.error} />
      ) : posts.length > 0 ? (
        <div className="space-y-2">
          {posts.map((post) => (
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
              images={post.images}
              artwork={post.artwork}
              isLiked={post.isLiked}
              isDisliked={post.isDisliked}
              isSaved={post.isSaved}
            />
          ))}
        </div>
      ) : (
        <EmptyState
          title={searchTerm ? "Postingan tidak ditemukan" : "Belum ada postingan"}
          description={searchTerm ? undefined : "Postingan dari akun pengguna akan muncul di sini."}
        />
      )}
    </section>
  );
}
