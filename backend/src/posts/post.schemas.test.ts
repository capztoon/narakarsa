import assert from "node:assert/strict";
import test from "node:test";
import {
  createPostCommentSchema,
  createPostSchema,
  postFeedQuerySchema,
  postReactionSchema,
} from "./post.schemas";

test("post feed query validates filters and defaults", () => {
  assert.deepEqual(postFeedQuerySchema.parse({}), {
    tab: "for-you",
    sort: "newest",
    filter: "all",
    search: "",
    categories: [],
  });
  assert.equal(
    postFeedQuerySchema.safeParse({ tab: "unknown", sort: "random" }).success,
    false,
  );
});

test("post feed query accepts a bounded author username filter", () => {
  assert.equal(postFeedQuerySchema.parse({ author: "@vendor" }).author, "@vendor");
  assert.equal(postFeedQuerySchema.safeParse({ author: "" }).success, false);
  assert.equal(postFeedQuerySchema.safeParse({ author: "a".repeat(101) }).success, false);
});

test("post creation requires non-empty content and category", () => {
  assert.equal(createPostSchema.safeParse({ category: "Dekorasi", content: " Halo " }).success, true);
  assert.equal(createPostSchema.safeParse({ category: " ", content: " " }).success, false);
});

test("post reactions allow unlike or one of the supported reactions", () => {
  assert.equal(postReactionSchema.safeParse({ reaction: null }).success, true);
  assert.equal(postReactionSchema.safeParse({ reaction: "LIKE" }).success, true);
  assert.equal(postReactionSchema.safeParse({ reaction: "LOVE" }).success, false);
});

test("comment replies require a valid parent UUID and non-empty content", () => {
  assert.equal(
    createPostCommentSchema.safeParse({
      content: "Balasan",
      parentId: "00000000-0000-4000-8000-000000000001",
    }).success,
    true,
  );
  assert.equal(
    createPostCommentSchema.safeParse({ content: "Balasan", parentId: "not-a-uuid" }).success,
    false,
  );
  assert.equal(createPostCommentSchema.safeParse({ content: " " }).success, false);
});
