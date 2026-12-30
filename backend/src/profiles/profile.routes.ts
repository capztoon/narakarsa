import { Router, type Request } from "express";
import { errors as joseErrors } from "jose";
import { prisma } from "../db/prisma";
import { verifyNeonAccessToken } from "../auth/neon-auth";
import { createAssetReadUrl } from "../storage/s3-client";
import { canViewCustomerInfo } from "./profile-access";

export const profileRouter = Router();

async function getViewer(request: Request) {
  const token = request.header("authorization")?.match(/^Bearer ([^\s]+)$/)?.[1];
  if (!token) return null;

  try {
    const payload = await verifyNeonAccessToken(token);
    if (typeof payload.sub !== "string" || !payload.sub) return null;
    const viewer = await prisma.user.findUnique({
      where: { neon_auth_user_id: payload.sub },
      select: {
        id: true,
        is_active: true,
        roles: { select: { name: true } },
      },
    });
    return viewer?.is_active === false ? null : viewer;
  } catch (error) {
    if (error instanceof joseErrors.JOSEError) return null;
    throw error;
  }
}

async function resolveAvatarUrl(value: string | null, userId: string) {
  if (!value) return null;
  if (value === `users/${userId}/avatar`) return createAssetReadUrl(value);

  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:" ? value : null;
  } catch {
    return null;
  }
}

profileRouter.get("/:username", async (request, response) => {
  const viewer = await getViewer(request);

  const username = (request.params.username ?? "")
    .replace(/^@/, "")
    .trim();
  if (!username) {
    response.status(400).json({ error: "Username is required" });
    return;
  }

  const target = await prisma.user.findFirst({
    where: {
      username: { equals: username, mode: "insensitive" },
    },
    select: {
      id: true,
      name: true,
      email: true,
      username: true,
      phoneNumber: true,
      gender: true,
      birthDate: true,
      bio: true,
      avatar_url: true,
      is_active: true,
      roles: { select: { name: true } },
      user_addresses: {
        where: { is_primary: true },
        select: { city: true, full_address: true },
        take: 1,
      },
      vendor_application: {
        select: {
          business_name: true,
          category: true,
          business_email: true,
          business_phone: true,
          city: true,
          description: true,
          status: true,
        },
      },
      vendors: {
        select: {
          business_name: true,
          description: true,
          is_verified: true,
          is_open: true,
          rating_avg: true,
        },
        take: 1,
      },
    },
  });

  if (!target || target.is_active === false || !target.username) {
    response.status(404).json({ error: "Profile not found" });
    return;
  }

  const isOwner = viewer?.id === target.id;
  const canViewInfo = canViewCustomerInfo(
    target.roles.name,
    target.id,
    viewer?.id ?? null,
    viewer?.roles.name ?? "",
  );
  const primaryAddress = target.user_addresses[0] ?? null;
  const vendor = target.vendors[0] ?? null;
  const isVendor = target.roles.name === "VENDOR";
  const posts =
    target.roles.name === "CUSTOMER"
      ? await prisma.posts.findMany({
          where: { author_id: target.id, author_type: "CUSTOMER" },
          select: {
            id: true,
            title: true,
            content: true,
            created_at: true,
            post_images: {
              orderBy: { display_order: "asc" },
              select: { media_url: true, media_type: true },
            },
          },
          orderBy: { created_at: "desc" },
          take: 30,
        })
      : [];

  response.setHeader("Cache-Control", "no-store");
  response.json({
    profile: {
      name: target.name,
      username: target.username,
      role: target.roles.name,
      bio: target.bio,
      avatarUrl: await resolveAvatarUrl(target.avatar_url, target.id),
      isOwner,
      canViewInfo,
      info: canViewInfo
        ? {
            phoneNumber: target.phoneNumber,
            city: primaryAddress?.city ?? target.vendor_application?.city ?? null,
            ...(isOwner
              ? {
                  email: target.email,
                  fullAddress: primaryAddress?.full_address ?? null,
                  gender: target.gender,
                  birthDate: target.birthDate?.toISOString().slice(0, 10) ?? null,
                }
              : {}),
          }
        : null,
      vendor: isVendor
        ? {
            businessName:
              vendor?.business_name ??
              target.vendor_application?.business_name ??
              target.name,
            category: target.vendor_application?.category ?? "Vendor",
            city: target.vendor_application?.city ?? null,
            businessEmail:
              vendor?.is_verified === true ||
              target.vendor_application?.status === "APPROVED"
                ? target.vendor_application?.business_email ?? null
                : null,
            businessPhone:
              vendor?.is_verified === true ||
              target.vendor_application?.status === "APPROVED"
                ? target.vendor_application?.business_phone ?? null
                : null,
            description:
              vendor?.description ?? target.vendor_application?.description ?? target.bio,
            isVerified: vendor?.is_verified ?? false,
            isOpen: vendor?.is_open ?? false,
            rating: vendor?.rating_avg?.toString() ?? null,
            applicationStatus: target.vendor_application?.status ?? null,
          }
        : null,
      posts: posts.map((post) => ({
        id: post.id,
        title: post.title,
        content: post.content,
        createdAt: post.created_at?.toISOString() ?? null,
        images: post.post_images.map((image) => ({
          url: image.media_url,
          type: image.media_type,
        })),
      })),
    },
  });
});
