import { Router, type Request } from "express";
import { errors as joseErrors } from "jose";
import { verifyNeonAccessToken } from "../auth/neon-auth";
import { prisma } from "../db/prisma";

export const activityRouter = Router();

async function getViewer(request: Request) {
  const token = request.header("authorization")?.match(/^Bearer ([^\s]+)$/)?.[1];
  if (!token) return null;

  try {
    const payload = await verifyNeonAccessToken(token);
    if (typeof payload.sub !== "string" || !payload.sub) return null;
    const viewer = await prisma.user.findUnique({
      where: { neon_auth_user_id: payload.sub },
      select: { id: true, is_active: true },
    });
    return viewer?.is_active === false ? null : viewer;
  } catch (error) {
    if (error instanceof joseErrors.JOSEError) return null;
    throw error;
  }
}

activityRouter.get("/:kind", async (request, response) => {
  const viewer = await getViewer(request);
  if (!viewer) {
    response.status(401).json({ error: "Authentication required" });
    return;
  }
  const kind = request.params.kind;
  if (kind === "notifications") {
    const notifications = await prisma.notifications.findMany({
      where: { user_id: viewer.id },
      orderBy: { created_at: "desc" },
      take: 200,
    });
    response.setHeader("Cache-Control", "no-store");
    response.json({
      records: notifications.map((notification) => ({
        id: notification.id,
        title: notification.title,
        detail: notification.detail,
        time: notification.created_at.toISOString(),
        unread: notification.read_at === null,
        starred: notification.starred_at !== null,
        deleted: notification.deleted_at !== null,
        system: notification.type === "SYSTEM" || notification.type === "ORDER_CREATED",
        following: notification.type === "FOLLOW",
      })),
    });
    return;
  }
  if (kind === "inbox") {
    const memberships = await prisma.conversation_participants.findMany({
      where: { user_id: viewer.id },
      orderBy: { joined_at: "desc" },
      take: 200,
      include: {
        conversations: {
          include: {
            participants: {
              where: { user_id: { not: viewer.id } },
              include: { users: { select: { name: true } } },
            },
            messages: {
              orderBy: { created_at: "desc" },
              take: 1,
            },
          },
        },
      },
    });
    response.setHeader("Cache-Control", "no-store");
    response.json({
      records: memberships.map((membership) => {
        const lastMessage = membership.conversations.messages[0] ?? null;
        const title =
          membership.conversations.participants
            .map((participant) => participant.users.name)
            .join(", ") || "Percakapan";
        return {
          id: membership.conversation_id,
          title,
          detail: lastMessage?.content ?? "Belum ada pesan.",
          time: lastMessage?.created_at.toISOString() ?? membership.joined_at.toISOString(),
          unread: Boolean(
            lastMessage &&
              lastMessage.sender_id !== viewer.id &&
              (!membership.last_read_at || lastMessage.created_at > membership.last_read_at),
          ),
          starred: membership.starred_at !== null,
          deleted: membership.deleted_at !== null,
          system: false,
          following: false,
        };
      }),
    });
    return;
  }
  response.status(404).json({ error: "Activity type not found" });
});

activityRouter.patch("/:kind/:recordId", async (request, response) => {
  const viewer = await getViewer(request);
  if (!viewer) {
    response.status(401).json({ error: "Authentication required" });
    return;
  }
  const kind = request.params.kind;
  const recordId = request.params.recordId;
  if (
    (kind !== "notifications" && kind !== "inbox") ||
    typeof recordId !== "string" ||
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(recordId)
  ) {
    response.status(400).json({ error: "Activity record is invalid" });
    return;
  }

  const { action, value } = request.body ?? {};
  const now = new Date();
  if (action === "read") {
    const result =
      kind === "notifications"
        ? await prisma.notifications.updateMany({
            where: { id: recordId, user_id: viewer.id },
            data: { read_at: now },
          })
        : await prisma.conversation_participants.updateMany({
            where: { conversation_id: recordId, user_id: viewer.id },
            data: { last_read_at: now },
          });
    if (!result.count) {
      response.status(404).json({ error: "Activity record not found" });
      return;
    }
    response.status(204).end();
    return;
  }
  if ((action === "starred" || action === "deleted") && typeof value === "boolean") {
    const result =
      kind === "notifications"
        ? await prisma.notifications.updateMany({
            where: { id: recordId, user_id: viewer.id },
            data: {
              ...(action === "starred"
                ? { starred_at: value ? now : null }
                : { deleted_at: value ? now : null }),
            },
          })
        : await prisma.conversation_participants.updateMany({
            where: { conversation_id: recordId, user_id: viewer.id },
            data: {
              ...(action === "starred"
                ? { starred_at: value ? now : null }
                : { deleted_at: value ? now : null }),
            },
          });
    if (!result.count) {
      response.status(404).json({ error: "Activity record not found" });
      return;
    }
    response.status(204).end();
    return;
  }
  response.status(400).json({ error: "Activity action is invalid" });
});
