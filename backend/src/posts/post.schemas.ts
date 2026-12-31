import { z } from "zod";

export const postFeedQuerySchema = z.object({
  tab: z.enum(["for-you", "following"]).default("for-you"),
  sort: z.enum(["newest", "oldest", "popular"]).default("newest"),
  filter: z.enum(["all", "promo", "nearby"]).default("all"),
  search: z.string().trim().max(100).default(""),
  author: z.string().trim().min(1).max(100).optional(),
  categories: z.array(z.string().trim().min(1).max(100)).max(10).default([]),
});

export const createPostSchema = z.object({
  category: z.string().trim().min(1).max(100),
  content: z.string().trim().min(1).max(2000),
});

export const postReactionSchema = z.object({
  reaction: z.enum(["LIKE", "DISLIKE"]).nullable(),
});

export const createPostCommentSchema = z.object({
  content: z.string().trim().min(1).max(1000),
  parentId: z.string().uuid().optional(),
});
