import { z } from "zod";
import type { FeedPostData } from "@/components/2_molecules/FeedPostCard";

const feedPostSchema = z.object({
  id: z.string(),
  author: z.string(),
  handle: z.string(),
  createdAt: z.string(),
  category: z.string(),
  body: z.string(),
  artwork: z.enum(["wedding", "decor", "catering", "music", "photography"]),
  likes: z.number().int().nonnegative(),
  dislikes: z.number().int().nonnegative(),
  comments: z.number().int().nonnegative(),
  imageCount: z.number().int().nonnegative(),
  images: z.array(z.string()),
  isFollowing: z.boolean(),
  isNearby: z.boolean(),
  isPromotion: z.boolean(),
  isLiked: z.boolean(),
  isDisliked: z.boolean(),
  isSaved: z.boolean(),
  canFollow: z.boolean(),
  postType: z.enum(["REVIEW", "PROMO", "SHOWCASE"]),
  rating: z.number().nullable(),
});
const feedResponseSchema = z.object({ posts: z.array(feedPostSchema) });
const postResponseSchema = z.object({ post: feedPostSchema });
const reactionResponseSchema = z.object({
  reaction: z.enum(["LIKE", "DISLIKE"]).nullable(),
  likes: z.number().int().nonnegative(),
  dislikes: z.number().int().nonnegative(),
});
const apiErrorSchema = z.object({ error: z.string() });

export interface ThreadComment {
  id: string;
  author: string;
  handle: string;
  createdAt: string;
  body: string;
  replies: ThreadComment[];
}

const threadCommentSchema: z.ZodType<ThreadComment> = z.lazy(() =>
  z.object({
    id: z.string(),
    author: z.string(),
    handle: z.string(),
    createdAt: z.string(),
    body: z.string(),
    replies: z.array(threadCommentSchema),
  }),
);
const commentsResponseSchema = z.object({
  comments: z.array(threadCommentSchema),
  totalCount: z.number().int().nonnegative(),
});
const commentResponseSchema = z.object({ comment: threadCommentSchema });

export interface FeedPostFilters {
  tab?: "for-you" | "following";
  sort?: "newest" | "oldest" | "popular";
  filter?: "all" | "promo" | "nearby";
  search?: string;
  author?: string;
  categories?: string[];
}

async function requestJson<T>(
  path: string,
  schema: z.ZodType<T>,
  init?: RequestInit,
): Promise<T> {
  let response: Response;
  try {
    response = await fetch(path, { cache: "no-store", ...init });
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") throw error;
    throw new Error("Tidak dapat terhubung ke server postingan. Coba lagi.");
  }

  let body: unknown;
  try {
    body = await response.json();
  } catch {
    throw new Error("Server postingan mengirim respons yang tidak dapat dibaca.");
  }
  if (!response.ok) {
    const parsedError = apiErrorSchema.safeParse(body);
    throw new Error(
      parsedError.success ? parsedError.data.error : "Permintaan postingan gagal.",
    );
  }
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    console.error("Posts API response did not match its schema.", parsed.error);
    throw new Error("Respons server postingan tidak sesuai format.");
  }
  return parsed.data;
}

export async function getPosts(
  filters: FeedPostFilters = {},
  signal?: AbortSignal,
): Promise<FeedPostData[]> {
  const params = new URLSearchParams();
  if (filters.tab) params.set("tab", filters.tab);
  if (filters.sort) params.set("sort", filters.sort);
  if (filters.filter) params.set("filter", filters.filter);
  if (filters.search) params.set("search", filters.search);
  if (filters.author) params.set("author", filters.author);
  for (const category of filters.categories ?? []) params.append("category", category);
  const query = params.toString();
  const response = await requestJson(
    `/api/posts${query ? `?${query}` : ""}`,
    feedResponseSchema,
    { signal },
  );
  return response.posts;
}

export async function getPost(postId: string, signal?: AbortSignal): Promise<FeedPostData> {
  const response = await requestJson(
    `/api/posts/${encodeURIComponent(postId)}`,
    postResponseSchema,
    { signal },
  );
  return response.post;
}

export async function createPost(input: {
  category: string;
  content: string;
}): Promise<FeedPostData> {
  const response = await requestJson("/api/posts", postResponseSchema, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  return response.post;
}

export async function getPostComments(postId: string, signal?: AbortSignal) {
  return requestJson(
    `/api/posts/${encodeURIComponent(postId)}/comments`,
    commentsResponseSchema,
    { signal },
  );
}

export async function createPostComment(
  postId: string,
  input: { content: string; parentId?: string },
) {
  return requestJson(
    `/api/posts/${encodeURIComponent(postId)}/comments`,
    commentResponseSchema,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    },
  );
}

export async function setPostReaction(
  postId: string,
  reaction: "LIKE" | "DISLIKE" | null,
) {
  return requestJson(
    `/api/posts/${encodeURIComponent(postId)}/reaction`,
    reactionResponseSchema,
    {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reaction }),
    },
  );
}

export async function setPostSaved(postId: string, saved: boolean) {
  const response = await fetch(`/api/posts/${encodeURIComponent(postId)}/save`, {
    method: saved ? "PUT" : "DELETE",
    cache: "no-store",
  });
  if (!response.ok) {
    let body: unknown;
    try {
      body = await response.json();
    } catch {
      throw new Error("Server postingan mengirim respons yang tidak dapat dibaca.");
    }
    const parsedError = apiErrorSchema.safeParse(body);
    throw new Error(
      parsedError.success ? parsedError.data.error : "Postingan gagal diperbarui.",
    );
  }
}
