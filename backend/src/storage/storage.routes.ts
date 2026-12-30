import { Router, type Request } from "express";
import rateLimit from "express-rate-limit";
import { errors as joseErrors } from "jose";
import { prisma } from "../db/prisma";
import { verifyNeonAccessToken } from "../auth/neon-auth";
import { createAssetReadUrl, uploadAsset } from "./s3-client";
import { detectImageType } from "./image-validation";

export const storageRouter = Router();

const supportedImageTypes = new Set<string>(["image/jpeg", "image/png", "image/webp"]);

type ProfileImage = "avatar" | "cover";

async function getUserId(request: Request): Promise<string | null> {
  const token = request.header("authorization")?.match(/^Bearer ([^\s]+)$/)?.[1];
  if (!token) return null;

  try {
    const payload = await verifyNeonAccessToken(token);
    if (typeof payload.sub !== "string" || !payload.sub) return null;
    const user = await prisma.user.findFirst({
      where: { neon_auth_user_id: payload.sub, is_active: { not: false } },
      select: { id: true },
    });
    return user?.id ?? null;
  } catch (error) {
    if (error instanceof joseErrors.JOSEError) return null;
    throw error;
  }
}

function getProfileImage(request: Request): ProfileImage | null {
  const image = request.params.image;
  return image === "avatar" || image === "cover" ? image : null;
}

async function getStoredImageUrl(
  value: string | null,
  userId: string,
  image: ProfileImage,
): Promise<string | null> {
  if (!value) return null;

  const expectedKey = `users/${userId}/${image}`;
  if (value === expectedKey) return createAssetReadUrl(value);

  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:" ? value : null;
  } catch {
    return null;
  }
}

storageRouter.get("/profile", async (request, response) => {
  const userId = await getUserId(request);
  if (!userId) {
    response.status(401).json({ error: "Authentication required" });
    return;
  }

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { username: true, avatar_url: true, banner_url: true },
  });
  if (!user) {
    response.status(401).json({ error: "User session no longer exists" });
    return;
  }

  const [avatarUrl, coverUrl] = await Promise.all([
    getStoredImageUrl(user.avatar_url, userId, "avatar"),
    getStoredImageUrl(user.banner_url, userId, "cover"),
  ]);
  response.setHeader("Cache-Control", "no-store");
  response.json({ username: user.username, avatarUrl, coverUrl });
});

storageRouter.put(
  "/profile/:image",
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 20,
    standardHeaders: "draft-8",
    legacyHeaders: false,
  }),
  async (request, response) => {
      const userId = await getUserId(request);
      if (!userId) {
        response.status(401).json({ error: "Authentication required" });
        return;
      }

      const image = getProfileImage(request);
      if (!image) {
        response.status(404).json({ error: "Profile image type not found" });
        return;
      }

      const contentTypeHeader = request.header("content-type")?.split(";")[0];
      const contentType = contentTypeHeader?.trim().toLowerCase();
      if (!contentType || !supportedImageTypes.has(contentType)) {
        response.status(415).json({ error: "Use a JPEG, PNG, or WebP image" });
        return;
      }

      const body: unknown = request.body;
      if (!Buffer.isBuffer(body) || body.length === 0) {
        response.status(400).json({ error: "Image data is required" });
        return;
      }

      if (detectImageType(body) !== contentType) {
        response.status(415).json({ error: "Image content does not match its file type" });
        return;
      }

      const key = `users/${userId}/${image}`;
      await uploadAsset(key, body, contentType);

      const updatedUser = await prisma.user.update({
        where: { id: userId },
        data: image === "avatar" ? { avatar_url: key } : { banner_url: key },
        select: { username: true },
      });

      response.setHeader("Cache-Control", "no-store");
      response.json({
        username: updatedUser.username,
        image,
        url: await createAssetReadUrl(key),
      });
    },
  );
