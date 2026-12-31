import Link from "next/link";
import { MessageCircle, Share2, ThumbsDown, ThumbsUp } from "lucide-react";
import { Button } from "../1_atoms";
import { cn } from "@/lib/utils";

function formatCount(count: number) {
  return new Intl.NumberFormat("id-ID", {
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(count);
}

export function PostActionBar({
  likes,
  dislikes,
  comments,
  isLiked,
  isDisliked,
  commentHref,
  onLike,
  onDislike,
  onShare,
  disabled = false,
}: {
  likes: number;
  dislikes: number;
  comments: number;
  isLiked: boolean;
  isDisliked: boolean;
  commentHref: string;
  onLike: () => void;
  onDislike: () => void;
  onShare: () => void;
  disabled?: boolean;
}) {
  return (
    <div className="mt-3 flex w-full items-center gap-1 border-t border-outline pt-2">
      <Button
        type="button"
        size="sm"
        variant={isLiked ? "tonal" : "text"}
        aria-label={isLiked ? "Batalkan suka" : "Sukai postingan"}
        aria-pressed={isLiked}
        disabled={disabled}
        onClick={onLike}
        className={cn("h-9 px-2 text-on-surface-muted", isLiked && "text-primary")}
      >
        <ThumbsUp className={cn("h-4 w-4", isLiked && "fill-current")} aria-hidden="true" />
        {formatCount(likes + (isLiked ? 1 : 0))}
      </Button>
      <Button
        type="button"
        size="sm"
        variant={isDisliked ? "tonal" : "text"}
        aria-label={isDisliked ? "Batalkan tidak suka" : "Tidak suka postingan"}
        aria-pressed={isDisliked}
        disabled={disabled}
        onClick={onDislike}
        className={cn("h-9 px-2 text-on-surface-muted", isDisliked && "text-primary")}
      >
        <ThumbsDown className={cn("h-4 w-4", isDisliked && "fill-current")} aria-hidden="true" />
        {formatCount(dislikes + (isDisliked ? 1 : 0))}
      </Button>
      <Button
        type="button"
        size="sm"
        variant="text"
        onClick={onShare}
        className="h-9 px-2 text-on-surface-muted"
      >
        <Share2 className="h-4 w-4" aria-hidden="true" />
        Bagikan
      </Button>
      <Link
        href={commentHref}
        aria-label={`${formatCount(comments)} komentar`}
        className="ml-auto inline-flex h-9 items-center gap-2 rounded-full px-2 text-sm font-medium text-on-surface-muted transition hover:bg-surface-high"
      >
        <MessageCircle className="h-4 w-4" aria-hidden="true" />
        {formatCount(comments)}
      </Link>
    </div>
  );
}
