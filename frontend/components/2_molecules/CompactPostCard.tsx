"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Avatar, Card } from "../1_atoms";
import { PostActionBar } from "./PostActionBar";
import { PostBadges } from "./PostBadges";
import { PostOverflowMenu } from "./PostOverflowMenu";
import { MarkdownText } from "./MarkdownText";
import { POST_IMAGES } from "@/lib/post-images";
import type { PostArtwork } from "./FeedPostCard";

export interface CompactPostCardProps {
  id?: string;
  author: string;
  handle: string;
  createdAt: string;
  category?: string;
  isPromotion?: boolean;
  body: string;
  likes: number;
  dislikes: number;
  comments: number;
  imageCount: number;
  artwork?: PostArtwork;
}

export function CompactPostCard({
  id,
  author,
  handle,
  createdAt,
  category,
  isPromotion = false,
  body,
  likes,
  dislikes,
  comments,
  imageCount,
  artwork,
}: CompactPostCardProps) {
  const router = useRouter();
  const [isLiked, setIsLiked] = useState(false);
  const [isDisliked, setIsDisliked] = useState(false);
  const [isSaved, setIsSaved] = useState(false);
  const [isHidden, setIsHidden] = useState(false);
  const [actionMessage, setActionMessage] = useState("");
  const markdownRef = useRef<HTMLDivElement>(null);
  const [isTextOverflowing, setIsTextOverflowing] = useState(false);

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
  }, [body]);

  if (isHidden) return null;

  async function sharePost() {
    if (!navigator.clipboard?.writeText) {
      setActionMessage("Browser ini tidak mendukung salin tautan.");
      return;
    }

    try {
      await navigator.clipboard.writeText(
        `${window.location.origin}/posts${id ? `?post=${encodeURIComponent(id)}` : ""}`,
      );
      setActionMessage("Tautan postingan disalin.");
    } catch {
      setActionMessage("Tautan tidak dapat disalin. Silakan coba lagi.");
    }
  }

  return (
    <Card
      variant="outlined"
      className="cursor-pointer p-3 sm:p-4"
      onClick={(event) => {
        if ((event.target as HTMLElement).closest("a, button")) return;
        if (id) router.push(`/posts?post=${encodeURIComponent(id)}`);
      }}
      onKeyDown={(event) => {
        if ((event.key === "Enter" || event.key === " ") && !(event.target as HTMLElement).closest("a, button")) {
          event.preventDefault();
          if (id) router.push(`/posts?post=${encodeURIComponent(id)}`);
        }
      }}
    >
      <article aria-label={`Postingan oleh ${author}`}>
        <div className="flex items-center gap-2">
          <div className="flex min-w-0 flex-1 items-center gap-2">
            <Link
              href={id ? `/posts?post=${encodeURIComponent(id)}` : "/posts"}
              className="flex min-w-0 items-center gap-2 rounded-xl focus-visible:outline-2 focus-visible:outline-primary"
            >
              <Avatar name={author} size="sm" />
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-on-surface">{author}</p>
                <p className="truncate text-[11px] text-on-surface-muted">
                  {handle} · {createdAt}
                </p>
              </div>
            </Link>
            <PostBadges category={category} isPromotion={isPromotion} />
          </div>
          <PostOverflowMenu
            isSaved={isSaved}
            onToggleSaved={() => setIsSaved((saved) => !saved)}
            onCopyLink={sharePost}
            onReport={() => setActionMessage("Fitur laporan belum tersedia.")}
            onHide={() => setIsHidden(true)}
          />
        </div>

        <div className="mt-2 flex items-center gap-3">
          <div className="min-w-0 flex-1">
            <div className="relative">
              <MarkdownText
                ref={markdownRef}
                className="h-10 overflow-hidden text-xs leading-5 text-on-surface"
              >
                {body}
              </MarkdownText>
              {isTextOverflowing && (
                <Link
                  className="absolute bottom-0 right-0 bg-white pl-1 text-[11px] font-medium leading-5 text-on-surface-muted hover:text-primary"
                  href={id ? `/posts?post=${encodeURIComponent(id)}` : "/posts"}
                >
                  …Lihat selengkapnya
                </Link>
              )}
            </div>
            {actionMessage && (
              <p className="mt-2 text-xs text-on-surface-muted" role="status">
                {actionMessage}
              </p>
            )}
          </div>

          {imageCount > 0 && artwork && (
            <div
              aria-label={`${imageCount} foto`}
              role="img"
              className="relative w-28 shrink-0 overflow-hidden rounded-xl bg-surface-high"
            >
              <img
                src={POST_IMAGES[artwork][0]}
                alt=""
                aria-hidden="true"
                className="absolute inset-0 h-full w-full scale-125 object-cover blur-xl"
              />
              <img
                src={POST_IMAGES[artwork][0]}
                alt={`Foto pertama postingan ${author}`}
                className="relative z-[1] block h-auto w-full object-contain"
              />
              {imageCount > 1 && (
                <span className="absolute bottom-1.5 right-1.5 z-[2] rounded-full bg-black/75 px-2 py-0.5 text-[10px] font-semibold text-white">
                  +{imageCount - 1}
                </span>
              )}
            </div>
          )}
        </div>

        <PostActionBar
          likes={likes}
          dislikes={dislikes}
          comments={comments}
          isLiked={isLiked}
          isDisliked={isDisliked}
          commentHref={id ? `/posts?post=${encodeURIComponent(id)}` : "/posts"}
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
      </article>
    </Card>
  );
}
