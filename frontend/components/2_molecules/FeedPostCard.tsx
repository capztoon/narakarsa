"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Avatar, Button, Card } from "../1_atoms";
import { CompactPostCard } from "./CompactPostCard";
import { PostActionBar } from "./PostActionBar";
import { ImageCarousel } from "./ImageCarousel";
import { PostBadges } from "./PostBadges";
import { PostOverflowMenu } from "./PostOverflowMenu";
import { MarkdownText } from "./MarkdownText";
import { usePostInteractions } from "@/components/4_templates/usePostInteractions";
import { followAccount, unfollowAccount } from "@/services/connection.service";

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
  images: string[];
  isFollowing: boolean;
  isNearby: boolean;
  isPromotion: boolean;
  isLiked: boolean;
  isDisliked: boolean;
  isSaved: boolean;
  canFollow: boolean;
  postType: "REVIEW" | "PROMO" | "SHOWCASE";
  rating: number | null;
}

export function FeedPostCard({
  post,
  compact = false,
}: {
  post: FeedPostData;
  compact?: boolean;
}) {
  const router = useRouter();
  const [isHidden, setIsHidden] = useState(false);
  const [shareMessage, setShareMessage] = useState("");
  const [actionMessage, setActionMessage] = useState("");
  const [isTextOverflowing, setIsTextOverflowing] = useState(false);
  const [isFollowing, setIsFollowing] = useState(post.isFollowing);
  const [isFollowPending, setIsFollowPending] = useState(false);
  const markdownRef = useRef<HTMLDivElement>(null);
  const interactions = usePostInteractions(post);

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

  async function toggleFollow() {
    if (isFollowPending) return;
    setIsFollowPending(true);
    setActionMessage("");
    try {
      const username = post.handle.replace(/^@/, "");
      if (isFollowing) {
        await unfollowAccount(username);
      } else {
        await followAccount(username);
      }
      setIsFollowing(!isFollowing);
    } catch (error) {
      setActionMessage(
        error instanceof Error ? error.message : "Status mengikuti belum dapat diperbarui.",
      );
    } finally {
      setIsFollowPending(false);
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
        likes={interactions.likes}
        dislikes={interactions.dislikes}
        comments={post.comments}
        imageCount={post.imageCount}
        images={post.images}
        artwork={post.artwork}
        isLiked={interactions.isLiked}
        isDisliked={interactions.isDisliked}
        isSaved={interactions.isSaved}
        isPending={interactions.isPending}
        interactionError={interactions.error}
        onLike={() => void interactions.toggleReaction("LIKE")}
        onDislike={() => void interactions.toggleReaction("DISLIKE")}
        onToggleSaved={() => void interactions.toggleSaved()}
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
          {post.canFollow && (
            <Button
              type="button"
              size="sm"
              variant={isFollowing ? "text" : "outlined"}
              disabled={isFollowPending}
              onClick={() => void toggleFollow()}
              className="shrink-0"
            >
              {isFollowPending ? "..." : isFollowing ? "Mengikuti" : "Ikuti"}
            </Button>
          )}
          <PostOverflowMenu
            isSaved={interactions.isSaved}
            onToggleSaved={() => void interactions.toggleSaved()}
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
          imageUrls={post.images}
          imageGalleryHref={`/posts-images/${encodeURIComponent(post.id)}?artwork=${post.artwork}&count=${post.imageCount}`}
        />

        <PostActionBar
          likes={interactions.likes}
          dislikes={interactions.dislikes}
          comments={post.comments}
          isLiked={interactions.isLiked}
          isDisliked={interactions.isDisliked}
          disabled={interactions.isPending}
          commentHref={`/posts?post=${encodeURIComponent(post.id)}`}
          onLike={() => void interactions.toggleReaction("LIKE")}
          onDislike={() => void interactions.toggleReaction("DISLIKE")}
          onShare={sharePost}
        />

        {interactions.error && (
          <p className="mt-2 text-xs text-danger" role="alert">
            {interactions.error}
          </p>
        )}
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
