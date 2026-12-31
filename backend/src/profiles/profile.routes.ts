import { Router, type Request } from "express";
import { errors as joseErrors } from "jose";
import { prisma } from "../db/prisma";
import { verifyNeonAccessToken } from "../auth/neon-auth";
import { createAssetReadUrl } from "../storage/s3-client";
import { canViewCustomerInfo } from "./profile-access";

export const profileRouter = Router();

function getUsername(request: Request) {
  const param = request.params.username;
  return (typeof param === "string" ? param : "").replace(/^@/, "").trim();
}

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

profileRouter.patch("/:username", async (request, response) => {
  const viewer = await getViewer(request);
  if (!viewer) {
    response.status(401).json({ error: "Authentication required" });
    return;
  }
  const username = getUsername(request);
  const target = await prisma.user.findFirst({
    where: { username: { equals: username, mode: "insensitive" } },
    select: { id: true, roles: { select: { name: true } } },
  });
  if (!target) {
    response.status(404).json({ error: "Profile not found" });
    return;
  }
  if (target.id !== viewer.id) {
    response.status(403).json({ error: "You can only update your own profile" });
    return;
  }
  if (
    !request.body ||
    typeof request.body.bio !== "string" ||
    request.body.bio.length > 2000
  ) {
    response.status(400).json({ error: "Profile description is invalid" });
    return;
  }

  const bio = request.body.bio.trim();
  await prisma.$transaction(async (transaction) => {
    await transaction.user.update({
      where: { id: viewer.id },
      data: { bio },
    });
    if (target.roles.name === "VENDOR") {
      await transaction.vendors.updateMany({
        where: { owner_user_id: viewer.id },
        data: { description: bio },
      });
    }
  });
  response.json({ bio });
});

profileRouter.patch("/:username/availability", async (request, response) => {
  const viewer = await getViewer(request);
  if (!viewer) {
    response.status(401).json({ error: "Authentication required" });
    return;
  }
  const username = getUsername(request);
  const target = await prisma.user.findFirst({
    where: { username: { equals: username, mode: "insensitive" } },
    select: { id: true, roles: { select: { name: true } } },
  });
  if (!target) {
    response.status(404).json({ error: "Profile not found" });
    return;
  }
  if (target.id !== viewer.id || target.roles.name !== "VENDOR") {
    response.status(403).json({ error: "You cannot update this business availability" });
    return;
  }
  if (typeof request.body?.isOpen !== "boolean") {
    response.status(400).json({ error: "Availability value is invalid" });
    return;
  }
  const result = await prisma.vendors.updateMany({
    where: { owner_user_id: viewer.id },
    data: { is_open: request.body.isOpen },
  });
  if (!result.count) {
    response.status(404).json({ error: "Business profile not found" });
    return;
  }
  response.json({ isOpen: request.body.isOpen });
});

profileRouter.get("/:username", async (request, response) => {
  const viewer = await getViewer(request);

  const username = getUsername(request);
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
          website_url: true,
          city: true,
          description: true,
          status: true,
        },
      },
      vendors: {
        select: {
          id: true,
          business_name: true,
          description: true,
          is_verified: true,
          is_open: true,
          rating_avg: true,
          services: {
            where: { is_active: true },
            orderBy: { name: "asc" },
            select: {
              id: true,
              name: true,
              description: true,
              base_price: true,
              categories: { select: { name: true } },
            },
          },
          vendor_schedules: {
            orderBy: { day_of_week: "asc" },
            select: {
              day_of_week: true,
              open_time: true,
              close_time: true,
              is_available: true,
            },
          },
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
  const isVendor = target.roles.name === "VENDOR";
  const vendor = target.vendors[0] ?? null;
  const postAuthorId = isVendor ? vendor?.id : target.id;
  const postAuthorType = isVendor ? "VENDOR" : "CUSTOMER";
  const [posts, postCount, followerCount, followingCount, customerIds] = await Promise.all([
    postAuthorId
      ? prisma.posts.findMany({
          where: { author_id: postAuthorId, author_type: postAuthorType },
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
      : [],
    postAuthorId
      ? prisma.posts.count({
          where: { author_id: postAuthorId, author_type: postAuthorType },
        })
      : 0,
    prisma.user_follows.count({ where: { followed_user_id: target.id } }),
    prisma.user_follows.count({ where: { follower_user_id: target.id } }),
    vendor
      ? prisma.service_orders.groupBy({
          by: ["customer_id"],
          where: { vendor_id: vendor.id },
        })
      : Promise.resolve([]),
  ]);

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
            rating: vendor?.rating_avg?.toString() ?? null,
            applicationStatus: target.vendor_application?.status ?? null,
            isOpen: vendor?.is_open ?? false,
            websiteUrl: target.vendor_application?.website_url ?? null,
            services:
              vendor?.services.map((service) => ({
                id: service.id,
                name: service.name,
                detail: service.description ?? "",
                category: service.categories.name,
                price: `Mulai Rp ${new Intl.NumberFormat("id-ID").format(Number(service.base_price))}`,
              })) ?? [],
            businessHours:
              vendor?.vendor_schedules.map((schedule) => ({
                days: new Intl.DateTimeFormat("id-ID", {
                  weekday: "long",
                  timeZone: "UTC",
                }).format(new Date(Date.UTC(2024, 0, schedule.day_of_week + 7))),
                hours:
                  schedule.is_available === false
                    ? "Tutup"
                    : `${schedule.open_time.toISOString().slice(11, 16)}–${schedule.close_time.toISOString().slice(11, 16)}`,
              })) ?? [],
            stats: {
              posts: postCount,
              followers: followerCount,
              following: followingCount,
              customers: customerIds.length,
              services: vendor?.services.length ?? 0,
            },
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
