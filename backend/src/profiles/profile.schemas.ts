import { z } from "zod";

const nameSchema = z.string().trim().min(1).max(80);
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
const birthDateSchema = z
  .string()
  .trim()
  .refine((value) => {
    if (!value) return true;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const date = new Date(`${value}T00:00:00.000Z`);
    return (
      Number.isFinite(date.getTime()) &&
      date.toISOString().slice(0, 10) === value &&
      value <= new Date().toISOString().slice(0, 10)
    );
  }, "Tanggal lahir tidak valid");

const customerProfileSchema = z.object({
  gender: z.enum(["FEMALE", "MALE", "UNDISCLOSED"]),
  birthDate: birthDateSchema,
  city: z.string().trim().min(1).max(100),
  fullAddress: z.string().trim().min(5).max(2000),
});

const businessProfileSchema = z.object({
  businessName: z.string().trim().min(2).max(255),
  category: z.string().trim().min(1).max(100),
  businessPhone: phoneNumberSchema,
  businessEmail: z.string().trim().toLowerCase().email().max(254),
  city: z.string().trim().min(1).max(100),
  fullAddress: z.string().trim().min(5).max(2000),
  postalCode: z.string().trim().max(10),
  websiteUrl: z.union([
    z.literal(""),
    z.string().trim().url().max(2048),
  ]),
});

export const profileUpdateSchema = z
  .object({
    name: nameSchema.optional(),
    username: usernameSchema.optional(),
    phoneNumber: phoneNumberSchema.optional(),
    bio: z.string().trim().max(2000).optional(),
    customer: customerProfileSchema.optional(),
    business: businessProfileSchema.optional(),
  })
  .strict()
  .superRefine((profile, context) => {
    if (Object.values(profile).every((value) => value === undefined)) {
      context.addIssue({
        code: "custom",
        message: "Setidaknya satu data profil harus diperbarui",
      });
    }
    if (profile.customer && profile.business) {
      context.addIssue({
        code: "custom",
        message: "Data customer dan bisnis tidak dapat diperbarui bersamaan",
      });
    }
    if (profile.name && profile.username) {
      const normalizedName = profile.name.toLocaleLowerCase("id").replace(/[^a-z0-9]/g, "");
      const normalizedUsername = profile.username.replace(/[^a-z0-9]/g, "");
      if (normalizedName && normalizedName === normalizedUsername) {
        context.addIssue({
          code: "custom",
          path: ["username"],
          message: "Username tidak boleh sama dengan nama lengkap",
        });
      }
    }
  });
