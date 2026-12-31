import { Router, type Request, type Response } from "express";
import { errors as joseErrors } from "jose";
import { Prisma } from "../generated/prisma/client";
import { verifyNeonAccessToken } from "../auth/neon-auth";
import { prisma } from "../db/prisma";
import {
  createPostCommentSchema,
  createPostSchema,
  postFeedQuerySchema,
  postReactionSchema,
} from "./post.schemas";

export const postRouter = Router();

const feedInclude = {
  post_images: {
    orderBy: [{ display_order: "asc" as const }, { id: "asc" as const }],
    select: { media_url: true },
  },
  _count: { select: { comments: true } },
} satisfies Prisma.postsInclude;

type FeedPostRecord = Prisma.postsGetPayload<{ include: typeof feedInclude }>;

interface Viewer {
  id: string;
  name: string;
  username: string | null;
  role: string;
  vendor: { id: string; name: string; slug: string } | null;
  city: string;
}

async function getViewer(request: Request): Promise<Viewer | null> {
  const token = request.header("authorization")?.match(/^Bearer ([^\s]+)$/)?.[1];
  if (!token) return null;

  let authUserId: string;
  try {
    const payload = await verifyNeonAccessToken(token);
    if (typeof payload.sub !== "string" || !payload.sub) return null;
    authUserId = payload.sub;
  } catch (error) {
    if (error instanceof joseErrors.JOSEError) return null;
    throw error;
  }

  const user = await prisma.user.findUnique({
    where: { neon_auth_user_id: authUserId },
    select: {
      id: true,
      name: true,
      username: true,
      is_active: true,
      roles: { select: { name: true } },
      user_addresses: {
        where: { is_primary: true },
        take: 1,
        select: { city: true },
      },
      vendors: {
        take: 1,
        select: { id: true, business_name: true, slug: true },
      },
    },
  });
  if (!user || user.is_active === false) return null;
  const vendor = user.vendors[0];

  return {
    id: user.id,
    name: user.name,
    username: user.username,
    role: user.roles.name,
    vendor: vendor
      ? { id: vendor.id, name: vendor.business_name, slug: vendor.slug }
      : null,
    city: user.user_addresses[0]?.city ?? "",
  };
}

function sendAuthenticationRequired(response: Response) {
  response.status(401).json({ error: "Authentication required" });
}

function getPostId(request: Request): string | null {
  const param = request.params.postId;
  const postId = typeof param === "string" ? param : "";
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    postId,
  )
    ? postId
    : null;
}

async function getPostOwnerUserId(
  post: { author_id: string; author_type: "CUSTOMER" | "VENDOR" },
) {
  if (post.author_type === "CUSTOMER") return post.author_id;
  const vendor = await prisma.vendors.findUnique({
    where: { id: post.author_id },
    select: { owner_user_id: true },
  });
  return vendor?.owner_user_id ?? null;
}

async function createPostNotification(
  transaction: Prisma.TransactionClient,
  values: {
    recipientId: string;
    actor: Viewer;
    postId: string;
    type: "POST_LIKE" | "POST_COMMENT";
    detail: string;
  },
) {
  if (values.recipientId === values.actor.id) return;
  await transaction.notifications.create({
    data: {
      user_id: values.recipientId,
      actor_id: values.actor.id,
      post_id: values.postId,
      type: values.type,
      title:
        values.type === "POST_LIKE"
          ? `${values.actor.name} menyukai postinganmu`
          : `${values.actor.name} mengomentari postinganmu`,
      detail: values.detail,
    },
  });
}

function getPostQuery(request: Request) {
  const params = new URL(request.originalUrl, "http://localhost").searchParams;
  return postFeedQuerySchema.safeParse({
    tab: params.get("tab") ?? undefined,
    sort: params.get("sort") ?? undefined,
    filter: params.get("filter") ?? undefined,
    search: params.get("search") ?? undefined,
    author: params.get("author") ?? undefined,
    categories: params.getAll("category"),
  });
}

function artworkForCategory(category: string) {
  if (category === "Pernikahan" || category === "Ulang tahun") return "wedding";
  if (category === "Katering") return "catering";
  if (category === "Musik & hiburan") return "music";
  if (category === "Fotografi") return "photography";
  return "decor";
}

async function getFollowingAuthorIds(viewerId: string) {
  const relationships = await prisma.user_follows.findMany({
    where: { follower_user_id: viewerId },
    select: {
      followed_user_id: true,
      followed: { select: { vendors: { select: { id: true } } } },
    },
  });
  return {
    customerIds: relationships.map((relationship) => relationship.followed_user_id),
    vendorIds: relationships.flatMap((relationship) =>
      relationship.followed.vendors.map((vendor) => vendor.id),
    ),
  };
}

async function mapFeedPosts(
  posts: FeedPostRecord[],
  viewer: Viewer | null,
) {
  const customerIds = [
    ...new Set(posts.filter((post) => post.author_type === "CUSTOMER").map((post) => post.author_id)),
  ];
  const vendorIds = [
    ...new Set(posts.filter((post) => post.author_type === "VENDOR").map((post) => post.author_id)),
  ];

  const [customers, vendors, reactions, savedPosts, followingAuthors] = await Promise.all([
    customerIds.length
      ? prisma.user.findMany({
          where: { id: { in: customerIds }, is_active: { not: false } },
          select: {
            id: true,
            name: true,
            username: true,
            user_addresses: {
              where: { is_primary: true },
              take: 1,
              select: { city: true },
            },
          },
        })
      : [],
    vendorIds.length
      ? prisma.vendors.findMany({
          where: { id: { in: vendorIds }, users: { is_active: { not: false } } },
          select: {
            id: true,
            business_name: true,
            owner_user_id: true,
            users: {
              select: {
                username: true,
                vendor_application: { select: { city: true } },
              },
            },
          },
        })
      : [],
    viewer && posts.length
      ? prisma.post_reactions.findMany({
          where: { user_id: viewer.id, post_id: { in: posts.map((post) => post.id) } },
          select: { post_id: true, reaction: true },
        })
      : [],
    viewer && posts.length
      ? prisma.saved_posts.findMany({
          where: { user_id: viewer.id, post_id: { in: posts.map((post) => post.id) } },
          select: { post_id: true },
        })
      : [],
    viewer ? getFollowingAuthorIds(viewer.id) : Promise.resolve({ customerIds: [], vendorIds: [] }),
  ]);

  const customerById = new Map(customers.map((customer) => [customer.id, customer]));
  const vendorById = new Map(vendors.map((vendor) => [vendor.id, vendor]));
  const reactionsByPost = new Map<string, { LIKE: number; DISLIKE: number }>();
  const viewerReaction = new Map(reactions.map((reaction) => [reaction.post_id, reaction.reaction]));
  const savedPostIds = new Set(savedPosts.map((saved) => saved.post_id));
  const followingCustomerIds = new Set(followingAuthors.customerIds);
  const followingVendorIds = new Set(followingAuthors.vendorIds);

  if (posts.length) {
    const counts = await prisma.post_reactions.groupBy({
      by: ["post_id", "reaction"],
      where: { post_id: { in: posts.map((post) => post.id) } },
      _count: { _all: true },
    });
    for (const count of counts) {
      const current = reactionsByPost.get(count.post_id) ?? { LIKE: 0, DISLIKE: 0 };
      current[count.reaction] = count._count._all;
      reactionsByPost.set(count.post_id, current);
    }
  }

  return posts.map((post) => {
    const author =
      post.author_type === "VENDOR"
        ? vendorById.get(post.author_id)
        : customerById.get(post.author_id);
    const reactionCounts = reactionsByPost.get(post.id) ?? { LIKE: 0, DISLIKE: 0 };
    const authorCity =
      post.author_type === "VENDOR"
        ? vendorById.get(post.author_id)?.users.vendor_application?.city ?? ""
        : customerById.get(post.author_id)?.user_addresses[0]?.city ?? "";
    const following =
      post.author_type === "VENDOR"
        ? followingVendorIds.has(post.author_id)
        : followingCustomerIds.has(post.author_id);
    const authorUserId =
      post.author_type === "VENDOR"
        ? vendorById.get(post.author_id)?.owner_user_id
        : post.author_id;

    return {
      id: post.id,
      author: author
        ? "business_name" in author
          ? author.business_name
          : author.name
        : "Akun tidak tersedia",
      handle: author
        ? `@${post.author_type === "VENDOR"
            ? vendorById.get(post.author_id)?.users.username ?? "akun"
            : customerById.get(post.author_id)?.username ?? "akun"}`
        : "@akun",
      createdAt: post.created_at?.toISOString() ?? new Date(0).toISOString(),
      category: post.category ?? "Umum",
      body: post.content,
      artwork: artworkForCategory(post.category ?? ""),
      likes: reactionCounts.LIKE,
      dislikes: reactionCounts.DISLIKE,
      comments: post._count.comments,
      imageCount: post.post_images.length,
      images: post.post_images.map((image) => image.media_url),
      isFollowing: following,
      isNearby:
        Boolean(viewer?.city && authorCity) &&
        viewer?.city.toLocaleLowerCase("id") === authorCity.toLocaleLowerCase("id"),
      isPromotion: post.is_sponsored === true || post.post_type === "PROMO",
      isLiked: viewerReaction.get(post.id) === "LIKE",
      isDisliked: viewerReaction.get(post.id) === "DISLIKE",
      isSaved: savedPostIds.has(post.id),
      canFollow: Boolean(viewer && authorUserId && authorUserId !== viewer.id),
      postType: post.post_type,
      rating: post.rating,
    };
  });
}

postRouter.get("/", async (request, response) => {
  const parsed = getPostQuery(request);
  if (!parsed.success) {
    response.status(400).json({ error: "Filter postingan tidak valid" });
    return;
  }
  const viewer = await getViewer(request);
  const { tab, sort, filter, search, author, categories } = parsed.data;
  const conditions: Prisma.postsWhereInput[] = [];

  if (author) {
    const target = await prisma.user.findFirst({
      where: { username: { equals: author.replace(/^@/, ""), mode: "insensitive" } },
      select: {
        id: true,
        is_active: true,
        vendors: { select: { id: true } },
      },
    });
    if (!target || target.is_active === false) {
      response.setHeader("Cache-Control", "no-store");
      response.json({ posts: [] });
      return;
    }
    const authorConditions: Prisma.postsWhereInput[] = [
      { author_type: "CUSTOMER", author_id: target.id },
      ...target.vendors.map((vendor) => ({
        author_type: "VENDOR" as const,
        author_id: vendor.id,
      })),
    ];
    conditions.push({ OR: authorConditions });
  }

  if (search) {
    conditions.push({
      OR: [
        { content: { contains: search, mode: "insensitive" } },
        { title: { contains: search, mode: "insensitive" } },
        { category: { contains: search, mode: "insensitive" } },
      ],
    });
  }
  if (categories.length) conditions.push({ category: { in: categories } });
  if (filter === "promo") {
    conditions.push({ OR: [{ is_sponsored: true }, { post_type: "PROMO" }] });
  }
  if (tab === "following") {
    if (!viewer) {
      response.status(401).json({ error: "Masuk untuk melihat postingan akun yang diikuti" });
      return;
    }
    const following = await getFollowingAuthorIds(viewer.id);
    const followedAuthors: Prisma.postsWhereInput[] = [];
    if (following.customerIds.length) {
      followedAuthors.push({
        author_type: "CUSTOMER",
        author_id: { in: following.customerIds },
      });
    }
    if (following.vendorIds.length) {
      followedAuthors.push({
        author_type: "VENDOR",
        author_id: { in: following.vendorIds },
      });
    }
    if (followedAuthors.length === 0) {
      response.setHeader("Cache-Control", "no-store");
      response.json({ posts: [] });
      return;
    }
    conditions.push({ OR: followedAuthors });
  }

  const posts = await prisma.posts.findMany({
    ...(conditions.length ? { where: { AND: conditions } } : {}),
    include: feedInclude,
    orderBy: { created_at: sort === "oldest" ? "asc" : "desc" },
    take: 100,
  });
  let results = await mapFeedPosts(posts, viewer);

  if (filter === "nearby") results = results.filter((post) => post.isNearby);
  if (sort === "popular") results.sort((first, second) => second.likes - first.likes);
  response.setHeader("Cache-Control", "no-store");
  response.json({ posts: results });
});

postRouter.get("/:postId", async (request, response) => {
  const postId = getPostId(request);
  if (!postId) {
    response.status(400).json({ error: "ID postingan tidak valid" });
    return;
  }
  const post = await prisma.posts.findUnique({
    where: { id: postId },
    include: feedInclude,
  });
  if (!post) {
    response.status(404).json({ error: "Postingan tidak ditemukan" });
    return;
  }
  const [mappedPost] = await mapFeedPosts([post], await getViewer(request));
  response.setHeader("Cache-Control", "no-store");
  response.json({ post: mappedPost });
});

postRouter.post("/", async (request, response) => {
  const viewer = await getViewer(request);
  if (!viewer) {
    sendAuthenticationRequired(response);
    return;
  }
  if (viewer.role !== "CUSTOMER" && !(viewer.role === "VENDOR" && viewer.vendor)) {
    response.status(403).json({ error: "Akun ini tidak dapat membuat postingan" });
    return;
  }

  const parsed = createPostSchema.safeParse(request.body);
  if (!parsed.success) {
    response.status(400).json({
      error: "Data postingan tidak valid",
      details: parsed.error.issues.map((issue) => ({
        field: issue.path.join("."),
        message: issue.message,
      })),
    });
    return;
  }

  const post = await prisma.posts.create({
    data: {
      author_id: viewer.vendor?.id ?? viewer.id,
      author_type: viewer.vendor ? "VENDOR" : "CUSTOMER",
      post_type: "SHOWCASE",
      category: parsed.data.category,
      content: parsed.data.content,
    },
    include: feedInclude,
  });
  const [mappedPost] = await mapFeedPosts([post], viewer);
  response.status(201).json({ post: mappedPost });
});

postRouter.get("/:postId/comments", async (request, response) => {
  const postId = getPostId(request);
  if (!postId) {
    response.status(400).json({ error: "ID postingan tidak valid" });
    return;
  }
  const postExists = await prisma.posts.findUnique({
    where: { id: postId },
    select: { id: true },
  });
  if (!postExists) {
    response.status(404).json({ error: "Postingan tidak ditemukan" });
    return;
  }

  const comments = await prisma.post_comments.findMany({
    where: { post_id: postId },
    orderBy: { created_at: "asc" },
    take: 500,
    include: {
      users: { select: { name: true, username: true } },
    },
  });
  const mapped = new Map(
    comments.map((comment) => [
      comment.id,
      {
        id: comment.id,
        author: comment.users.name,
        handle: `@${comment.users.username ?? "akun"}`,
        createdAt: comment.created_at.toISOString(),
        body: comment.content,
        replies: [] as Array<{
          id: string;
          author: string;
          handle: string;
          createdAt: string;
          body: string;
          replies: unknown[];
        }>,
      },
    ]),
  );
  const roots: typeof mapped extends Map<string, infer Value> ? Value[] : never = [];
  for (const comment of comments) {
    const current = mapped.get(comment.id);
    if (!current) continue;
    if (comment.parent_id) {
      const parent = mapped.get(comment.parent_id);
      if (parent) parent.replies.push(current);
    } else {
      roots.push(current);
    }
  }

  response.setHeader("Cache-Control", "no-store");
  response.json({ comments: roots, totalCount: comments.length });
});

postRouter.post("/:postId/comments", async (request, response) => {
  const viewer = await getViewer(request);
  if (!viewer) {
    sendAuthenticationRequired(response);
    return;
  }
  const postId = getPostId(request);
  if (!postId) {
    response.status(400).json({ error: "ID postingan tidak valid" });
    return;
  }
  const parsed = createPostCommentSchema.safeParse(request.body);
  if (!parsed.success) {
    response.status(400).json({
      error: "Komentar tidak valid",
      details: parsed.error.issues.map((issue) => ({
        field: issue.path.join("."),
        message: issue.message,
      })),
    });
    return;
  }

  const post = await prisma.posts.findUnique({
    where: { id: postId },
    select: { id: true, author_id: true, author_type: true },
  });
  if (!post) {
    response.status(404).json({ error: "Postingan tidak ditemukan" });
    return;
  }
  if (parsed.data.parentId) {
    const parent = await prisma.post_comments.findFirst({
      where: { id: parsed.data.parentId, post_id: postId },
      select: { id: true },
    });
    if (!parent) {
      response.status(400).json({ error: "Komentar yang dibalas tidak ditemukan" });
      return;
    }
  }
  const ownerId = await getPostOwnerUserId(post);
  const comment = await prisma.$transaction(async (transaction) => {
    const created = await transaction.post_comments.create({
      data: {
        post_id: postId,
        user_id: viewer.id,
        parent_id: parsed.data.parentId ?? null,
        content: parsed.data.content,
      },
    });
    if (ownerId) {
      await createPostNotification(transaction, {
        recipientId: ownerId,
        actor: viewer,
        postId,
        type: "POST_COMMENT",
        detail: parsed.data.content,
      });
    }
    return created;
  });

  response.status(201).json({
    comment: {
      id: comment.id,
      author: viewer.name,
      handle: `@${viewer.username ?? "akun"}`,
      createdAt: comment.created_at.toISOString(),
      body: comment.content,
      replies: [],
    },
  });
});

postRouter.put("/:postId/reaction", async (request, response) => {
  const viewer = await getViewer(request);
  if (!viewer) {
    sendAuthenticationRequired(response);
    return;
  }
  const postId = getPostId(request);
  if (!postId) {
    response.status(400).json({ error: "ID postingan tidak valid" });
    return;
  }
  const parsed = postReactionSchema.safeParse(request.body);
  if (!parsed.success) {
    response.status(400).json({ error: "Reaksi postingan tidak valid" });
    return;
  }
  const post = await prisma.posts.findUnique({
    where: { id: postId },
    select: { id: true, author_id: true, author_type: true },
  });
  if (!post) {
    response.status(404).json({ error: "Postingan tidak ditemukan" });
    return;
  }

  const previousReaction = await prisma.post_reactions.findUnique({
    where: { post_id_user_id: { post_id: postId, user_id: viewer.id } },
    select: { reaction: true },
  });
  const ownerId = await getPostOwnerUserId(post);
  await prisma.$transaction(async (transaction) => {
    if (parsed.data.reaction === null) {
      await transaction.post_reactions.deleteMany({
        where: { post_id: postId, user_id: viewer.id },
      });
      return;
    }
    await transaction.post_reactions.upsert({
      where: { post_id_user_id: { post_id: postId, user_id: viewer.id } },
      create: { post_id: postId, user_id: viewer.id, reaction: parsed.data.reaction },
      update: { reaction: parsed.data.reaction },
    });
    if (ownerId && previousReaction?.reaction !== parsed.data.reaction) {
      await createPostNotification(transaction, {
        recipientId: ownerId,
        actor: viewer,
        postId,
        type: "POST_LIKE",
        detail: parsed.data.reaction === "LIKE" ? "Menyukai postinganmu." : "Tidak menyukai postinganmu.",
      });
    }
  });

  const counts = await prisma.post_reactions.groupBy({
    by: ["reaction"],
    where: { post_id: postId },
    _count: { _all: true },
  });
  const countByType = new Map(counts.map((count) => [count.reaction, count._count._all]));
  response.setHeader("Cache-Control", "no-store");
  response.json({
    reaction: parsed.data.reaction,
    likes: countByType.get("LIKE") ?? 0,
    dislikes: countByType.get("DISLIKE") ?? 0,
  });
});

postRouter.put("/:postId/save", async (request, response) => {
  const viewer = await getViewer(request);
  if (!viewer) {
    sendAuthenticationRequired(response);
    return;
  }
  const postId = getPostId(request);
  if (!postId) {
    response.status(400).json({ error: "ID postingan tidak valid" });
    return;
  }
  const post = await prisma.posts.findUnique({ where: { id: postId }, select: { id: true } });
  if (!post) {
    response.status(404).json({ error: "Postingan tidak ditemukan" });
    return;
  }
  await prisma.saved_posts.upsert({
    where: { post_id_user_id: { post_id: postId, user_id: viewer.id } },
    create: { post_id: postId, user_id: viewer.id },
    update: {},
  });
  response.status(204).end();
});

postRouter.delete("/:postId/save", async (request, response) => {
  const viewer = await getViewer(request);
  if (!viewer) {
    sendAuthenticationRequired(response);
    return;
  }
  const postId = getPostId(request);
  if (!postId) {
    response.status(400).json({ error: "ID postingan tidak valid" });
    return;
  }
  await prisma.saved_posts.deleteMany({
    where: { post_id: postId, user_id: viewer.id },
  });
  response.status(204).end();
});
