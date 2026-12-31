import { Router, type Request, type Response } from "express";
import { errors as joseErrors } from "jose";
import { verifyNeonAccessToken } from "../auth/neon-auth";
import { prisma } from "../db/prisma";

export const connectionRouter = Router();

async function getViewer(request: Request) {
  const token = request.header("authorization")?.match(/^Bearer ([^\s]+)$/)?.[1];
  if (!token) return null;

  try {
    const payload = await verifyNeonAccessToken(token);
    if (typeof payload.sub !== "string" || !payload.sub) return null;
    const viewer = await prisma.user.findUnique({
      where: { neon_auth_user_id: payload.sub },
      select: { id: true, name: true, username: true, is_active: true },
    });
    return viewer?.is_active === false ? null : viewer;
  } catch (error) {
    if (error instanceof joseErrors.JOSEError) return null;
    throw error;
  }
}

function getUsername(request: Request) {
  const param = request.params.username;
  return (typeof param === "string" ? param : "").replace(/^@/, "").trim();
}

connectionRouter.get("/", async (request, response) => {
  const viewer = await getViewer(request);
  if (!viewer) {
    response.status(401).json({ error: "Authentication required" });
    return;
  }

  const kind = new URL(request.originalUrl, "http://localhost").searchParams.get("kind");
  if (kind !== "followers" && kind !== "following") {
    response.status(400).json({ error: "Connection type is invalid" });
    return;
  }

  const relations = await prisma.user_follows.findMany({
    where:
      kind === "followers"
        ? { followed_user_id: viewer.id }
        : { follower_user_id: viewer.id },
    orderBy: { created_at: "desc" },
    select: {
      follower_user_id: true,
      followed_user_id: true,
    },
  });
  const accountIds = relations.map((relation) =>
    kind === "followers" ? relation.follower_user_id : relation.followed_user_id,
  );
  const users = accountIds.length
    ? await prisma.user.findMany({
        where: { id: { in: accountIds }, is_active: { not: false } },
        select: {
          id: true,
          name: true,
          username: true,
          roles: { select: { name: true } },
          vendor_application: { select: { category: true } },
        },
      })
    : [];
  const userById = new Map(users.map((user) => [user.id, user]));
  const accounts = accountIds.flatMap((id) => {
    const user = userById.get(id);
    if (!user?.username || user.id === viewer.id) return [];
    return [
      {
        id: user.id,
        name: user.name,
        handle: user.username,
        category:
          user.vendor_application?.category ??
          (user.roles.name === "VENDOR" ? "Vendor" : "Pelanggan"),
      },
    ];
  });
  response.setHeader("Cache-Control", "no-store");
  response.json({ accounts });
});

connectionRouter.post("/:username", async (request, response) => {
  const viewer = await getViewer(request);
  if (!viewer) {
    response.status(401).json({ error: "Authentication required" });
    return;
  }
  const username = getUsername(request);
  const target = await prisma.user.findFirst({
    where: { username: { equals: username, mode: "insensitive" }, is_active: { not: false } },
    select: { id: true },
  });
  if (!target) {
    response.status(404).json({ error: "Account not found" });
    return;
  }
  if (target.id === viewer.id) {
    response.status(400).json({ error: "You cannot follow your own account" });
    return;
  }

  await prisma.$transaction(async (transaction) => {
    const existing = await transaction.user_follows.findUnique({
      where: {
        follower_user_id_followed_user_id: {
          follower_user_id: viewer.id,
          followed_user_id: target.id,
        },
      },
      select: { follower_user_id: true },
    });
    await transaction.user_follows.upsert({
      where: {
        follower_user_id_followed_user_id: {
          follower_user_id: viewer.id,
          followed_user_id: target.id,
        },
      },
      create: { follower_user_id: viewer.id, followed_user_id: target.id },
      update: {},
    });
    if (!existing) {
      await transaction.notifications.create({
        data: {
          user_id: target.id,
          actor_id: viewer.id,
          type: "FOLLOW",
          title: `${viewer.name} mulai mengikutimu`,
          detail: `@${viewer.username ?? "akun"} sekarang mengikuti akunmu.`,
        },
      });
    }
  });

  response.status(204).end();
});

connectionRouter.delete("/:username", async (request, response) => {
  const viewer = await getViewer(request);
  if (!viewer) {
    response.status(401).json({ error: "Authentication required" });
    return;
  }
  const username = getUsername(request);
  const target = await prisma.user.findFirst({
    where: { username: { equals: username, mode: "insensitive" } },
    select: { id: true },
  });
  if (!target) {
    response.status(404).json({ error: "Account not found" });
    return;
  }
  await prisma.user_follows.deleteMany({
    where: { follower_user_id: viewer.id, followed_user_id: target.id },
  });
  response.status(204).end();
});
