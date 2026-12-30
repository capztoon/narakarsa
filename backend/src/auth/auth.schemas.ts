import { z } from "zod";

const nameSchema = z.string().trim().min(1).max(80);
const emailSchema = z.string().trim().toLowerCase().email().max(254);
const authUserIdSchema = z.string().trim().uuid();
const usernameSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(3)
  .max(30)
  .regex(/^[a-z0-9._]+$/, "Username hanya boleh memakai huruf, angka, titik, dan garis bawah");
const phoneNumberSchema = z
  .string()
  .trim()
  .regex(/^\+[1-9]\d{7,14}$/, "Nomor HP tidak valid");
const dateOfBirthSchema = z
  .string()
  .trim()
  .refine((value) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const date = new Date(`${value}T00:00:00.000Z`);
    return (
      Number.isFinite(date.getTime()) &&
      date.toISOString().slice(0, 10) === value &&
      value <= new Date().toISOString().slice(0, 10)
    );
  }, "Tanggal lahir tidak valid")
  .transform((value) => new Date(`${value}T00:00:00.000Z`));

function rejectRealNameUsername(
  value: { name: string; username: string },
  context: z.RefinementCtx,
) {
  const normalizedName = value.name.toLocaleLowerCase("id").replace(/[^a-z0-9]/g, "");
  const normalizedUsername = value.username.replace(/[^a-z0-9]/g, "");
  if (normalizedName && normalizedName === normalizedUsername) {
    context.addIssue({
      code: "custom",
      path: ["username"],
      message: "Username tidak boleh sama dengan nama lengkap",
    });
  }
}

const addressSchema = z
  .object({
    fullAddress: z.string().trim().min(5).max(2000),
    city: z.string().trim().max(100).default(""),
    postalCode: z.string().trim().max(10).optional(),
    latitude: z.number().min(-90).max(90).optional(),
    longitude: z.number().min(-180).max(180).optional(),
  })
  .superRefine((address, context) => {
    if ((address.latitude === undefined) !== (address.longitude === undefined)) {
      context.addIssue({
        code: "custom",
        path: ["latitude"],
        message: "Koordinat latitude dan longitude harus diisi bersama",
      });
    }
  });

const customerProfileSchema = z
  .object({
    name: nameSchema,
    username: usernameSchema,
    gender: z.enum(["FEMALE", "MALE", "UNDISCLOSED"]),
    birthDate: dateOfBirthSchema,
    phoneNumber: phoneNumberSchema,
    address: addressSchema,
    bio: z.string().trim().max(160).optional(),
    email: emailSchema,
  })
  .superRefine(rejectRealNameUsername);

export const registerProfileSchema = customerProfileSchema.safeExtend({
  authUserId: authUserIdSchema,
});

const vendorProfileSchema = z
  .object({
    name: nameSchema,
    username: usernameSchema,
    phoneNumber: phoneNumberSchema,
    email: emailSchema,
    businessName: z.string().trim().min(2).max(255),
    category: z.string().trim().min(1).max(100),
    businessPhone: phoneNumberSchema,
    businessEmail: emailSchema,
    businessAddress: z.string().trim().min(5).max(2000),
    businessCity: z.string().trim().min(1).max(100),
    businessPostalCode: z.string().trim().max(10).optional(),
    description: z.string().trim().max(2000).optional(),
    websiteUrl: z.string().trim().max(2048).url().optional(),
  })
  .superRefine(rejectRealNameUsername);

export const vendorRegisterProfileSchema = vendorProfileSchema.safeExtend({
  authUserId: authUserIdSchema,
});
