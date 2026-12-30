"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Avatar, Card } from "../1_atoms";
import { CompactPostCard } from "./CompactPostCard";
import { PostActionBar } from "./PostActionBar";
import { ImageCarousel } from "./ImageCarousel";
import { PostBadges } from "./PostBadges";
import { PostOverflowMenu } from "./PostOverflowMenu";
import { MarkdownText } from "./MarkdownText";

export type PostArtwork = "wedding" | "decor" | "catering" | "music" | "photography";

export interface FeedPostData {
  id: string;
  author: string;
  handle: string;
  createdAt: string;
  category: string;
  body: string;
  artwork: PostArtwork;
  likes: number;
  dislikes?: number;
  comments: number;
  imageCount: number;
  isFollowing: boolean;
  isNearby: boolean;
  isPromotion: boolean;
}

export function FeedPostCard({
  post,
  compact = false,
}: {
  post: FeedPostData;
  compact?: boolean;
}) {
  const router = useRouter();
  const [isLiked, setIsLiked] = useState(false);
  const [isDisliked, setIsDisliked] = useState(false);
  const [isSaved, setIsSaved] = useState(false);
  const [isHidden, setIsHidden] = useState(false);
  const [shareMessage, setShareMessage] = useState("");
  const [actionMessage, setActionMessage] = useState("");
  const [isTextOverflowing, setIsTextOverflowing] = useState(false);
  const markdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = markdownRef.current;
    if (!element) return;

    const updateOverflow = () => {
      setIsTextOverflowing(element.scrollHeight > element.clientHeight + 1);
    };
    updateOverflow();

    const resizeObserver = new ResizeObserver(updateOverflow);
    resizeObserver.observe(element);
    return () => resizeObserver.disconnect();
  }, [post.body]);
  async function sharePost() {
    if (!navigator.clipboard?.writeText) {
      setShareMessage("Browser ini tidak mendukung salin tautan.");
      return;
    }

    try {
      await navigator.clipboard.writeText(
        `${window.location.origin}/posts?post=${encodeURIComponent(post.id)}`,
      );
      setShareMessage("Tautan postingan disalin.");
    } catch {
      setShareMessage("Tautan tidak dapat disalin. Silakan coba lagi.");
    }
  }

  if (isHidden) return null;

  if (compact) {
    return (
      <CompactPostCard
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
        artwork={post.artwork}
      />
    );
  }

  return (
    <Card
      variant="outlined"
      className="cursor-pointer space-y-4 overflow-hidden p-5 sm:p-6"
      onClick={(event) => {
        if ((event.target as HTMLElement).closest("a, button")) return;
        router.push(`/posts?post=${encodeURIComponent(post.id)}`);
      }}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          if ((event.target as HTMLElement).closest("a, button")) return;
          event.preventDefault();
          router.push(`/posts?post=${encodeURIComponent(post.id)}`);
        }
      }}
    >
      <article aria-labelledby={`post-title-${post.id}`}>
        <div className="flex items-center gap-3">
          <div className="flex min-w-0 flex-1 items-center gap-2">
            <Link
              href={`/posts?post=${encodeURIComponent(post.id)}`}
              className="flex min-w-0 items-center gap-3 rounded-xl focus-visible:outline-2 focus-visible:outline-primary"
            >
              <Avatar name={post.author} size="md" />
              <div className="min-w-0">
                <h2 id={`post-title-${post.id}`} className="truncate text-sm font-semibold text-on-surface hover:underline">
                  {post.author}
                </h2>
                <p className="truncate text-xs text-on-surface-muted">
                  {post.handle} · {post.createdAt}
                </p>
              </div>
            </Link>
            <PostBadges category={post.category} isPromotion={post.isPromotion} />
          </div>
          <PostOverflowMenu
            isSaved={isSaved}
            onToggleSaved={() => setIsSaved((saved) => !saved)}
            onCopyLink={sharePost}
            onReport={() => setActionMessage("Fitur laporan belum tersedia.")}
            onHide={() => setIsHidden(true)}
          />
        </div>

        <div className="mt-4">
          <div className="relative">
            <MarkdownText
              ref={markdownRef}
              className="h-[72px] overflow-hidden text-sm leading-6 text-on-surface"
            >
              {post.body}
            </MarkdownText>
            {isTextOverflowing && (
              <Link
                href={`/posts?post=${encodeURIComponent(post.id)}`}
                className="absolute bottom-0 right-0 bg-white pl-2 text-xs font-medium leading-6 text-on-surface-muted hover:text-primary"
              >
                …Lihat selengkapnya
              </Link>
            )}
          </div>
        </div>

        <ImageCarousel
          artwork={post.artwork}
          category={post.category}
          imageCount={post.imageCount}
          href={`/posts?post=${encodeURIComponent(post.id)}`}
          imageGalleryHref={`/posts-images/${encodeURIComponent(post.id)}?artwork=${post.artwork}&count=${post.imageCount}`}
        />

        <PostActionBar
          likes={post.likes}
          dislikes={post.dislikes ?? 0}
          comments={post.comments}
          isLiked={isLiked}
          isDisliked={isDisliked}
          commentHref={`/posts?post=${encodeURIComponent(post.id)}`}
          onLike={() => {
            setIsLiked((liked) => !liked);
            setIsDisliked(false);
          }}
          onDislike={() => {
            setIsDisliked((disliked) => !disliked);
            setIsLiked(false);
          }}
          onShare={sharePost}
        />

        {actionMessage && (
          <p className="mt-2 text-xs text-on-surface-muted" role="status">
            {actionMessage}
          </p>
        )}
        {shareMessage && (
          <p className="mt-2 text-xs text-on-surface-muted" role="status">
            {shareMessage}
          </p>
        )}

      </article>
    </Card>
  );
}
