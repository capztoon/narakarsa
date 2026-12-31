"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import {
  Bold,
  Code2,
  Italic,
  Link2,
  Send,
  Smile,
  Strikethrough,
} from "lucide-react";
import { Avatar, Badge, Button, Card, Textarea } from "@/components/1_atoms";
import { BottomDrawer, type BottomDrawerPhase } from "@/components/2_molecules/BottomDrawer";
import { PostActionBar } from "@/components/2_molecules/PostActionBar";
import { ImageCarousel } from "@/components/2_molecules/ImageCarousel";
import { MarkdownText } from "@/components/2_molecules/MarkdownText";
import { PostOverflowMenu } from "@/components/2_molecules/PostOverflowMenu";
import type { FeedPostData } from "@/components/2_molecules/FeedPostCard";
import { usePostInteractions } from "@/components/4_templates/usePostInteractions";
import { useSession } from "@/components/4_templates/SessionContext";
import {
  createPostComment,
  getPostComments,
  type ThreadComment,
} from "@/services/post.service";

const MARKDOWN_FORMATS = [
  { label: "Tebal", prefix: "**", suffix: "**", placeholder: "teks tebal", icon: Bold },
  { label: "Miring", prefix: "*", suffix: "*", placeholder: "teks miring", icon: Italic },
  {
    label: "Coret",
    prefix: "~~",
    suffix: "~~",
    placeholder: "teks dicoret",
    icon: Strikethrough,
  },
  { label: "Kode", prefix: "`", suffix: "`", placeholder: "kode", icon: Code2 },
  {
    label: "Tautan",
    prefix: "[",
    suffix: "](https://)",
    placeholder: "teks tautan",
    icon: Link2,
  },
] as const;

const COMMENT_EMOJIS = ["😀", "😊", "😍", "🥳", "😂", "✨", "💐", "❤️", "👏", "🎉"];

function CommentItem({
  comment,
  onReply,
}: {
  comment: ThreadComment;
  onReply: (comment: ThreadComment) => void;
}) {
  return (
    <article className="flex gap-3">
      <Avatar name={comment.author} size="sm" />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-baseline gap-x-2">
          <span className="text-sm font-semibold text-on-surface">{comment.author}</span>
          <span className="text-xs text-on-surface-muted">{comment.handle}</span>
          <span className="text-xs text-on-surface-muted">· {comment.createdAt}</span>
        </div>
        <MarkdownText className="mt-1 text-sm leading-6 text-on-surface">
          {comment.body}
        </MarkdownText>
        <Button
          type="button"
          variant="text"
          size="sm"
          onClick={() => onReply(comment)}
          className="mt-1 h-8 px-2 text-xs text-on-surface-muted"
        >
          Balas
        </Button>

        {comment.replies.length > 0 && (
          <div className="relative ml-2 mt-2 space-y-4 border-l-2 border-outline pl-4 sm:ml-3 sm:pl-5">
            {comment.replies.map((reply) => (
              <div
                key={reply.id}
                className="relative before:absolute before:-left-[18px] before:top-3 before:h-4 before:w-4 before:rounded-bl-xl before:border-b-2 before:border-l-2 before:border-outline sm:before:-left-[22px]"
              >
                <CommentItem comment={reply} onReply={onReply} />
              </div>
            ))}
          </div>
        )}
      </div>
    </article>
  );
}

function appendReply(
  comments: ThreadComment[],
  targetId: string,
  reply: ThreadComment,
): { comments: ThreadComment[]; appended: boolean } {
  let appended = false;
  const updatedComments = comments.map((comment) => {
    if (comment.id === targetId) {
      appended = true;
      return { ...comment, replies: [...comment.replies, reply] };
    }

    const updatedReplies = appendReply(comment.replies, targetId, reply);
    if (updatedReplies.appended) {
      appended = true;
      return { ...comment, replies: updatedReplies.comments };
    }
    return comment;
  });
  return { comments: appended ? updatedComments : comments, appended };
}

export function PostDetailView({ post }: { post: FeedPostData }) {
  const { user } = useSession();
  const [comments, setComments] = useState<ThreadComment[]>([]);
  const [commentCount, setCommentCount] = useState(post.comments);
  const [isCommentsLoading, setIsCommentsLoading] = useState(true);
  const [isSubmittingComment, setIsSubmittingComment] = useState(false);
  const [commentError, setCommentError] = useState("");
  const [draft, setDraft] = useState("");
  const [replyingTo, setReplyingTo] = useState<ThreadComment | null>(null);
  const [isComposerOpen, setIsComposerOpen] = useState(false);
  const [isEmojiPickerOpen, setIsEmojiPickerOpen] = useState(false);
  const [actionMessage, setActionMessage] = useState("");
  const [shareMessage, setShareMessage] = useState("");
  const composerRef = useRef<HTMLTextAreaElement>(null);
  const interactions = usePostInteractions(post);

  useEffect(() => {
    const controller = new AbortController();
    getPostComments(post.id, controller.signal)
      .then((result) => {
        setComments(result.comments);
        setCommentCount(result.totalCount);
      })
      .catch((error: unknown) => {
        if (error instanceof Error && error.name === "AbortError") return;
        setCommentError(
          error instanceof Error ? error.message : "Komentar gagal dimuat.",
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsCommentsLoading(false);
      });
    return () => controller.abort();
  }, [post.id]);

  useEffect(() => {
    if (!isComposerOpen) return;
    const frame = requestAnimationFrame(() => composerRef.current?.focus());
    return () => cancelAnimationFrame(frame);
  }, [isComposerOpen, replyingTo]);

  const closeComposer = useCallback(() => {
    setIsComposerOpen(false);
    setIsEmojiPickerOpen(false);
  }, []);

  const handleDrawerPhaseChange = useCallback((phase: BottomDrawerPhase) => {
    if (phase !== "primary") setIsEmojiPickerOpen(false);
  }, []);

  function insertMarkdown(prefix: string, suffix: string, placeholder: string) {
    const textarea = composerRef.current;
    const start = textarea?.selectionStart ?? draft.length;
    const end = textarea?.selectionEnd ?? draft.length;
    const selectedText = draft.slice(start, end);
    const insertedText = selectedText || placeholder;
    const nextDraft =
      draft.slice(0, start) + prefix + insertedText + suffix + draft.slice(end);
    const selectionStart = start + prefix.length;
    const selectionEnd = selectionStart + insertedText.length;

    setDraft(nextDraft);
    requestAnimationFrame(() => {
      const currentTextarea = composerRef.current;
      currentTextarea?.focus();
      currentTextarea?.setSelectionRange(selectionStart, selectionEnd);
    });
  }

  function insertEmoji(emoji: string) {
    const textarea = composerRef.current;
    const start = textarea?.selectionStart ?? draft.length;
    const end = textarea?.selectionEnd ?? draft.length;
    const nextDraft = draft.slice(0, start) + emoji + draft.slice(end);
    const cursorPosition = start + emoji.length;

    setDraft(nextDraft);
    requestAnimationFrame(() => {
      const currentTextarea = composerRef.current;
      currentTextarea?.focus();
      currentTextarea?.setSelectionRange(cursorPosition, cursorPosition);
    });
  }

  async function submitComment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const body = draft.trim();
    if (!body || isSubmittingComment) return;

    setIsSubmittingComment(true);
    setCommentError("");
    try {
      const result = await createPostComment(post.id, {
        content: body,
        ...(replyingTo ? { parentId: replyingTo.id } : {}),
      });
      if (replyingTo) {
        setComments((current) =>
          appendReply(current, replyingTo.id, result.comment).comments,
        );
      } else {
        setComments((current) => [result.comment, ...current]);
      }
      setCommentCount((current) => current + 1);
      setDraft("");
      setReplyingTo(null);
      closeComposer();
    } catch (error) {
      setCommentError(
        error instanceof Error ? error.message : "Komentar gagal dikirim.",
      );
    } finally {
      setIsSubmittingComment(false);
    }
  }

  function startReply(comment: ThreadComment) {
    setReplyingTo(comment);
    setIsEmojiPickerOpen(false);
    setIsComposerOpen(true);
  }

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

  return (
    <div className="space-y-4">
      <Card variant="outlined" className="p-4 sm:p-6">
        <article>
          <header className="mb-4 flex min-w-0 items-center gap-3">
            <Avatar name={post.author} size="md" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-on-surface">{post.author}</p>
              <p className="truncate text-xs text-on-surface-muted">
                {post.handle} · {post.createdAt}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
              <Badge className="rounded-full">{post.category}</Badge>
              {post.isPromotion && (
                <Badge variant="warning" className="rounded-full">
                  Promo
                </Badge>
              )}
            </div>
            <PostOverflowMenu
              isSaved={interactions.isSaved}
              onToggleSaved={() => void interactions.toggleSaved()}
              onCopyLink={sharePost}
              onReport={() => setActionMessage("Fitur laporan belum tersedia.")}
              onHide={() => {}}
            />
          </header>
          {actionMessage && (
            <p className="mb-3 text-xs text-on-surface-muted" role="status">
              {actionMessage}
            </p>
          )}
          <MarkdownText className="mt-4 text-sm leading-6 text-on-surface sm:text-base">
            {post.body}
          </MarkdownText>
          <ImageCarousel
            artwork={post.artwork}
            category={post.category}
            imageCount={post.imageCount}
            imageUrls={post.images}
            size="detail"
            imageGalleryHref={`/posts-images/${encodeURIComponent(post.id)}?artwork=${post.artwork}&count=${post.imageCount}`}
          />
          <PostActionBar
            likes={interactions.likes}
            dislikes={interactions.dislikes}
            comments={commentCount}
            isLiked={interactions.isLiked}
            isDisliked={interactions.isDisliked}
            disabled={interactions.isPending}
            commentHref="#comments"
            onLike={() => void interactions.toggleReaction("LIKE")}
            onDislike={() => void interactions.toggleReaction("DISLIKE")}
            onShare={() => void sharePost()}
          />
          {(interactions.error || actionMessage) && (
            <p className="mt-2 text-xs text-danger" role="alert">
              {interactions.error || actionMessage}
            </p>
          )}
          {shareMessage && (
            <p className="mt-2 text-xs text-on-surface-muted" role="status">
              {shareMessage}
            </p>
          )}
        </article>
      </Card>

      <Card variant="outlined" className="p-4 sm:p-6">
        <section id="comments" aria-labelledby="comments-heading">
          <div className="flex items-center justify-between border-b border-outline pb-3">
            <h2 id="comments-heading" className="text-base font-semibold text-on-surface">
              Komentar
            </h2>
            <span className="text-xs text-on-surface-muted">
              {commentCount}
            </span>
          </div>

          <button
            type="button"
            onClick={() => {
              setReplyingTo(null);
              setIsComposerOpen(true);
            }}
            aria-label="Tulis komentar"
            className="mt-4 flex w-full items-center gap-3 rounded-xl border border-outline-strong/50 bg-surface/60 p-3 text-left transition hover:bg-surface"
          >
            <Avatar name={user?.name ?? "Pengguna"} size="sm" />
            <span className="min-w-0 flex-1 truncate text-sm text-on-surface-muted">
              Tulis komentar...
            </span>
          </button>

          <div className="mt-6 space-y-6">
            {isCommentsLoading ? (
              <p className="text-sm text-on-surface-muted">Memuat komentar...</p>
            ) : commentError ? (
              <p className="text-sm text-danger" role="alert">{commentError}</p>
            ) : comments.length > 0 ? comments.map((comment) => (
              <CommentItem
                key={comment.id}
                comment={comment}
                onReply={startReply}
              />
            )) : (
              <p className="text-sm text-on-surface-muted">Belum ada komentar.</p>
            )}
          </div>
        </section>
      </Card>

      <BottomDrawer
        open={isComposerOpen}
        onClose={closeComposer}
        title={replyingTo ? "Balas komentar" : "Tulis komentar"}
        onPhaseChange={handleDrawerPhaseChange}
      >
        {replyingTo && (
          <div className="mb-3 flex items-center justify-between text-xs text-on-surface-muted">
            <span>Membalas {replyingTo.handle}</span>
            <button
              type="button"
              onClick={() => setReplyingTo(null)}
              className="font-medium text-primary hover:underline"
            >
              Batal
            </button>
          </div>
        )}
        <form onSubmit={submitComment} className="space-y-3">
          <Textarea
            ref={composerRef}
            aria-label={replyingTo ? `Balas ${replyingTo.handle}` : "Tulis komentar"}
            placeholder={replyingTo ? "Tulis balasan..." : "Tulis komentar..."}
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            rows={4}
            maxLength={1000}
            className="min-h-24"
          />
          <div className="relative flex items-center justify-between gap-3 border-t border-outline pt-2">
            {isEmojiPickerOpen && (
              <div
                role="dialog"
                aria-label="Pilih emoji"
                className="absolute bottom-full left-0 z-30 mb-2 grid max-h-40 w-56 grid-cols-5 gap-1 overflow-y-auto rounded-2xl border border-outline bg-white p-2 shadow-xl"
              >
                {COMMENT_EMOJIS.map((emoji) => (
                  <button
                    key={emoji}
                    type="button"
                    aria-label={`Emoji ${emoji}`}
                    onClick={() => insertEmoji(emoji)}
                    className="grid size-9 place-items-center rounded-lg text-xl transition hover:bg-surface"
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            )}
            <div className="flex min-w-0 items-center gap-1" role="toolbar" aria-label="Pemformatan">
              {MARKDOWN_FORMATS.map(({ label, prefix, suffix, placeholder, icon: Icon }) => (
                <button
                  key={label}
                  type="button"
                  aria-label={label}
                  title={label}
                  onClick={() => insertMarkdown(prefix, suffix, placeholder)}
                  className="grid size-9 shrink-0 place-items-center rounded-lg text-on-surface-muted transition hover:bg-surface hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  <Icon className="size-4" aria-hidden="true" />
                </button>
              ))}
              <button
                type="button"
                aria-label={isEmojiPickerOpen ? "Tutup emoji" : "Tambahkan emoji"}
                aria-expanded={isEmojiPickerOpen}
                onClick={() => setIsEmojiPickerOpen((open) => !open)}
                className="grid size-9 shrink-0 place-items-center rounded-lg text-on-surface-muted transition hover:bg-surface hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <Smile className="size-4" aria-hidden="true" />
              </button>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <span className="text-[11px] text-on-surface-muted">{draft.length}/1000</span>
              <Button type="submit" size="sm" disabled={!draft.trim() || isSubmittingComment}>
                <Send className="size-4" aria-hidden="true" />
                Kirim
              </Button>
            </div>
          </div>
        </form>
      </BottomDrawer>
    </div>
  );
}
