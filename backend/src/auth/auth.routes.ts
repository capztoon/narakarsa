import { Router, type Response } from "express";
import rateLimit from "express-rate-limit";
import { errors as joseErrors } from "jose";
import { Prisma } from "../generated/prisma/client";
import { prisma } from "../db/prisma";
import { deleteAsset } from "../storage/s3-client";
import { verifyNeonAccessToken } from "./neon-auth";
import {
  registerProfileSchema,
  vendorRegisterProfileSchema,
} from "./auth.schemas";

export const authRouter = Router();

const profileRegistrationRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-8",
  legacyHeaders: false,
});

const publicUserSelect = {
  id: true,
  name: true,
  email: true,
  username: true,
  createdAt: true,
  roles: { select: { name: true } },
} as const;

function validationDetails(error: { issues: Array<{ path: PropertyKey[]; message: string }> }) {
  return error.issues.map((issue) => ({
    field: issue.path.join("."),
    message: issue.message,
  }));
}

async function findNeonIdentity(authUserId: string, email: string) {
  const identities = await prisma.$queryRaw<Array<{ id: string; email: string }>>`
    SELECT "id"::text AS "id", "email"
    FROM neon_auth."user"
    WHERE "id" = ${authUserId}::uuid
      AND LOWER(BTRIM("email")) = ${email}
    LIMIT 1
  `;
  return identities[0];
}

async function findRoleId(name: "CUSTOMER" | "VENDOR") {
  const role = await prisma.roles.findUnique({
    where: { name },
    select: { id: true },
  });
  return role?.id;
}

function toPublicUser(user: {
  id: string;
  name: string;
  email: string;
  username: string | null;
  createdAt: Date | null;
  roles: { name: string };
}) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    username: user.username,
    createdAt: user.createdAt,
    role: user.roles.name,
  };
}

function handleUniqueConflict(error: unknown, response: Response) {
  if (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === "P2002"
  ) {
    response.status(409).json({ error: "Email atau username sudah digunakan" });
    return true;
  }
  return false;
}

authRouter.post("/register-profile", profileRegistrationRateLimit, async (request, response) => {
  const parsed = registerProfileSchema.safeParse(request.body);
  if (!parsed.success) {
    response.status(400).json({
      error: "Data profil pendaftaran tidak valid",
      details: validationDetails(parsed.error),
    });
    return;
  }

  const { authUserId, ...profile } = parsed.data;
  const identity = await findNeonIdentity(authUserId, profile.email);
  if (!identity) {
    response.status(401).json({ error: "Identitas Neon tidak ditemukan" });
    return;
  }

  const roleId = await findRoleId("CUSTOMER");
  if (!roleId) {
    response.status(503).json({ error: "Registration is not configured" });
    return;
  }

  try {
    const user = await prisma.user.create({
      data: {
        roleId,
        name: profile.name,
        username: profile.username,
        gender: profile.gender,
        birthDate: profile.birthDate,
        email: identity.email,
        phoneNumber: profile.phoneNumber,
        bio: profile.bio ?? null,
        neon_auth_user_id: identity.id,
        user_addresses: {
          create: {
            label: "Domisili",
            recipient_name: profile.name,
            phone_number: profile.phoneNumber,
            full_address: profile.address.fullAddress,
            city: profile.address.city,
            postal_code: profile.address.postalCode || null,
            ...(profile.address.latitude !== undefined &&
            profile.address.longitude !== undefined
              ? {
                  latitude: profile.address.latitude,
                  longitude: profile.address.longitude,
                }
              : {}),
            is_primary: true,
          },
        },
      },
      select: publicUserSelect,
    });

    response.status(201).json({ user: toPublicUser(user) });
  } catch (error) {
    if (handleUniqueConflict(error, response)) return;
    throw error;
  }
});

authRouter.post(
  "/vendor-register-profile",
  profileRegistrationRateLimit,
  async (request, response) => {
  const parsed = vendorRegisterProfileSchema.safeParse(request.body);
  if (!parsed.success) {
    response.status(400).json({
      error: "Data pendaftaran vendor tidak valid",
      details: validationDetails(parsed.error),
      },
    );
    return;
  }

  const { authUserId, ...profile } = parsed.data;
  const identity = await findNeonIdentity(authUserId, profile.email);
  if (!identity) {
    response.status(401).json({ error: "Identitas Neon tidak ditemukan" });
    return;
  }

  const roleId = await findRoleId("VENDOR");
  if (!roleId) {
    response.status(503).json({ error: "Registration is not configured" });
    return;
  }

  try {
    const { user, application } = await prisma.$transaction(async (transaction) => {
      const user = await transaction.user.create({
        data: {
          roleId,
          name: profile.name,
          username: profile.username,
          email: identity.email,
          phoneNumber: profile.phoneNumber,
          neon_auth_user_id: identity.id,
        },
        select: publicUserSelect,
      });

      const application = await transaction.vendor_applications.create({
        data: {
          owner_user_id: user.id,
          business_name: profile.businessName,
          category: profile.category,
          business_phone: profile.businessPhone,
          business_email: profile.businessEmail,
          full_address: profile.businessAddress,
          city: profile.businessCity,
          postal_code: profile.businessPostalCode || null,
          description: profile.description || null,
          website_url: profile.websiteUrl || null,
        },
        select: {
          business_name: true,
          status: true,
        },
      });

      return { user, application };
    });

    response.status(201).json({
      user: toPublicUser(user),
      application: {
        businessName: application.business_name,
        status: application.status,
      },
    });
  } catch (error) {
    if (handleUniqueConflict(error, response)) return;
    throw error;
  }
});

authRouter.get("/me", async (request, response) => {
  const token = request.header("authorization")?.match(/^Bearer ([^\s]+)$/)?.[1];
  if (!token) {
    response.status(401).json({ error: "Authentication required" });
    return;
  }

  let authUserId: string;
  try {
    const payload = await verifyNeonAccessToken(token);
    if (typeof payload.sub !== "string" || !payload.sub) {
      response.status(401).json({ error: "Invalid session" });
      return;
    }
    authUserId = payload.sub;
  } catch (error) {
    if (error instanceof joseErrors.JOSEError) {
      response.status(401).json({ error: "Invalid or expired session" });
      return;
    }
    throw error;
  }

  const user = await prisma.user.findUnique({
    where: { neon_auth_user_id: authUserId },
    select: { ...publicUserSelect, is_active: true },
  });
  if (!user || user.is_active === false) {
    response.status(404).json({ error: "User profile has not been created" });
    return;
  }

  response.setHeader("Cache-Control", "no-store");
  response.json({ user: toPublicUser(user) });
});

authRouter.delete(
  "/me",
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 5,
    standardHeaders: "draft-8",
    legacyHeaders: false,
  }),
  async (request, response) => {
  const token = request.header("authorization")?.match(/^Bearer ([^\s]+)$/)?.[1];
  if (!token) {
    response.status(401).json({ error: "Authentication required" });
    return;
  }

  let authUserId: string;
  try {
    const payload = await verifyNeonAccessToken(token);
    if (typeof payload.sub !== "string" || !payload.sub) {
      response.status(401).json({ error: "Invalid session" });
      return;
    }
    authUserId = payload.sub;
  } catch (error) {
    if (error instanceof joseErrors.JOSEError) {
      response.status(401).json({ error: "Invalid or expired session" });
      return;
    }
    throw error;
  }

  const user = await prisma.user.findUnique({
    where: { neon_auth_user_id: authUserId },
    select: {
      id: true,
      roles: { select: { name: true } },
      vendors: { select: { id: true } },
      avatar_url: true,
      banner_url: true,
    },
    },
  );
  if (!user) {
    response.status(404).json({ error: "User profile not found" });
    return;
  }

  const assetKeys: string[] = [];
  if (user.avatar_url === `users/${user.id}/avatar`) {
    assetKeys.push(user.avatar_url);
  }
  if (user.banner_url === `users/${user.id}/cover`) {
    assetKeys.push(user.banner_url);
  }
  await Promise.all(assetKeys.map((key) => deleteAsset(key)));

  await prisma.$transaction(async (transaction) => {
    await transaction.user_addresses.deleteMany({ where: { user_id: user.id } });
    await transaction.vendor_applications.deleteMany({
      where: { owner_user_id: user.id },
    });
    await transaction.posts.deleteMany({
      where: {
        OR: [
          { author_id: user.id, author_type: "CUSTOMER" },
          ...(user.vendors.length
            ? [
                {
                  author_id: { in: user.vendors.map((vendor) => vendor.id) },
                  author_type: "VENDOR" as const,
                },
              ]
            : []),
        ],
      },
    });
    if (user.vendors.length) {
      const vendorIds = user.vendors.map((vendor) => vendor.id);
      await transaction.services.updateMany({
        where: { vendor_id: { in: vendorIds } },
        data: { is_active: false },
      });
      await transaction.vendors.updateMany({
        where: { id: { in: vendorIds } },
        data: { is_open: false },
      });
    }
    await transaction.user.update({
      where: { id: user.id },
      data: {
        name: "Akun dihapus",
        email: `deleted+${user.id}@users.narakarsa.invalid`,
        phoneNumber: "",
        username: null,
        gender: null,
        birthDate: null,
        bio: null,
        avatar_url: null,
        banner_url: null,
        is_active: false,
      },
    });
  });

  response.setHeader("Cache-Control", "no-store");
  response.json({ message: "Profil telah dianonimkan dan riwayat transaksi dipertahankan." });
});
