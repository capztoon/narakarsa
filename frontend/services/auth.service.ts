import { neonAuthClient } from "@/lib/neon-auth-client";

export type AuthMode = "login" | "register";

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  username: string | null;
  role: "CUSTOMER" | "VENDOR";
}

export interface VendorApplicationSummary {
  businessName: string;
  status: "PENDING" | "APPROVED" | "REJECTED";
}

export interface AuthResponse {
  user: AuthUser;
  application?: VendorApplicationSummary;
  verificationRequired?: boolean;
  emailSent?: boolean;
}

export interface CustomerRegistrationPayload {
  name: string;
  username: string;
  gender: "FEMALE" | "MALE" | "UNDISCLOSED";
  birthDate: string;
  phoneNumber: string;
  address: {
    fullAddress: string;
    city: string;
    postalCode?: string;
    latitude?: number;
    longitude?: number;
  };
  bio?: string;
  email: string;
  password: string;
  confirmPassword?: string;
}

export interface VendorRegistrationPayload {
  name: string;
  username: string;
  phoneNumber: string;
  email: string;
  password: string;
  confirmPassword?: string;
  businessName: string;
  category: string;
  businessPhone: string;
  businessEmail: string;
  businessAddress: string;
  businessCity: string;
  businessPostalCode?: string;
  description?: string;
  websiteUrl?: string;
}

export interface VendorRegistrationResponse extends AuthResponse {
  application: VendorApplicationSummary;
  verificationRequired: boolean;
  emailSent: boolean;
}

export class AuthRequestError extends Error {
  constructor(
    message: string,
    readonly code?: string,
  ) {
    super(message);
    this.name = "AuthRequestError";
  }
}

type AuthPayload =
  | { email: string; password: string }
  | CustomerRegistrationPayload;

function getErrorDetails(value: unknown): { message?: string; code?: string } {
  if (!value || typeof value !== "object") return {};
  const error = value as Record<string, unknown>;
  const message =
    typeof error.message === "string"
      ? error.message
      : typeof error.error === "string"
        ? error.error
        : undefined;
  return {
    ...(message ? { message } : {}),
    ...(typeof error.code === "string" ? { code: error.code } : {}),
  };
}

function throwAuthError(error: unknown): never {
  const details = getErrorDetails(error);
  const message = details.message ?? "Autentikasi gagal. Coba lagi.";
  const lowerMessage = message.toLowerCase();
  const code =
    details.code ??
    (lowerMessage.includes("email") && lowerMessage.includes("verif")
      ? "EMAIL_NOT_VERIFIED"
      : undefined);
  throw new AuthRequestError(message, code);
}

async function postProfile<T>(
  kind: "customer" | "vendor",
  payload: unknown,
  validate: (value: unknown) => value is T,
): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`/api/profiles/${kind}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      cache: "no-store",
    });
  } catch (error) {
    if (error instanceof TypeError) {
      throw new Error("Tidak dapat terhubung ke server. Coba lagi.");
    }
    throw error;
  }

  let body: unknown;
  try {
    body = await response.json();
  } catch {
    throw new Error("Server mengirim respons yang tidak dapat dibaca. Coba lagi nanti.");
  }

  if (!response.ok) {
    const details = getErrorDetails(body);
    throw new AuthRequestError(
      details.message ?? `Permintaan gagal (HTTP ${response.status}). Coba lagi.`,
      details.code,
    );
  }
  if (!validate(body)) {
    throw new Error("Respons profil tidak sesuai. Periksa konfigurasi backend.");
  }
  return body;
}

function isProfileResponse(value: unknown): value is { user: AuthUser } {
  if (!value || typeof value !== "object" || !("user" in value)) return false;
  const user = value.user;
  if (!user || typeof user !== "object") return false;
  return (
    "id" in user &&
    typeof user.id === "string" &&
    "name" in user &&
    typeof user.name === "string" &&
    "email" in user &&
    typeof user.email === "string" &&
    "username" in user &&
    (typeof user.username === "string" || user.username === null) &&
    "role" in user &&
    (user.role === "CUSTOMER" || user.role === "VENDOR")
  );
}

async function getCurrentProfile(): Promise<AuthUser> {
  let response: Response;
  try {
    response = await fetch("/api/auth/session", { cache: "no-store" });
  } catch (error) {
    if (error instanceof TypeError) {
      throw new Error("Tidak dapat memverifikasi sesi login. Coba lagi.");
    }
    throw error;
  }

  const body: unknown = await response.json().catch(() => undefined);
  if (!response.ok) {
    const details = getErrorDetails(body);
    throw new AuthRequestError(details.message ?? "Sesi login belum dapat diverifikasi.");
  }
  if (!isProfileResponse(body)) {
    throw new Error("Profil pengguna tidak ditemukan setelah login.");
  }
  return body.user;
}

async function registerProfile(
  kind: "customer" | "vendor",
  payload: CustomerRegistrationPayload | VendorRegistrationPayload,
) {
  const { password, confirmPassword, ...profile } = payload;
  if (confirmPassword !== undefined && confirmPassword !== password) {
    throw new Error("Konfirmasi password tidak sama.");
  }

  const email = payload.email.trim().toLowerCase();
  const signupResult = await neonAuthClient.signUp.email({
    email,
    name: payload.name.trim(),
    password,
  });

  let authUserId: string | undefined;
  let emailVerified = false;
  if (signupResult.error) {
    const signupError = getErrorDetails(signupResult.error);
    const message = signupError.message?.toLowerCase() ?? "";
    const isExistingAccount =
      signupError.code?.toLowerCase().includes("already_exists") ||
      message.includes("already exists") ||
      message.includes("already registered");
    if (!isExistingAccount) throwAuthError(signupResult.error);

    const sessionResult = await neonAuthClient.getSession();
    if (sessionResult.error) throwAuthError(sessionResult.error);
    const currentUser = sessionResult.data?.user;
    if (currentUser?.email.trim().toLowerCase() === email) {
      authUserId = currentUser.id;
      emailVerified = currentUser.emailVerified;
    } else {
      const signinResult = await neonAuthClient.signIn.email({ email, password });
      if (signinResult.error) throwAuthError(signinResult.error);
      authUserId = signinResult.data?.user?.id;
      emailVerified = signinResult.data?.user?.emailVerified ?? false;
    }
  } else {
    authUserId = signupResult.data?.user?.id;
    emailVerified = signupResult.data?.user?.emailVerified ?? false;
  }

  if (!authUserId) {
    throw new Error("Neon Auth tidak mengembalikan ID pengguna.");
  }

  return postProfile(
    kind,
    { ...profile, authUserId },
    (value): value is {
      user: AuthUser;
      application?: VendorApplicationSummary;
    } => {
      if (!isProfileResponse(value)) return false;
      if (kind === "customer") return true;
      if (!("application" in value) || !value.application) return false;
      const application = value.application;
      return (
        typeof application === "object" &&
        "businessName" in application &&
        typeof application.businessName === "string" &&
        "status" in application &&
        ["PENDING", "APPROVED", "REJECTED"].includes(String(application.status))
      );
    },
  ).then((profileResponse) => ({
    user: profileResponse.user,
    ...(profileResponse.application ? { application: profileResponse.application } : {}),
    verificationRequired: !emailVerified,
    emailSent: !emailVerified,
  }));
}

export async function submitAuth(
  mode: AuthMode,
  payload: AuthPayload | VendorRegistrationPayload,
): Promise<AuthResponse> {
  if (mode === "register") {
    if (!("address" in payload)) {
      throw new Error("Data profil customer tidak lengkap.");
    }
    return registerProfile("customer", payload);
  }

  if (!("password" in payload)) {
    throw new Error("Email dan password wajib diisi.");
  }
  const result = await neonAuthClient.signIn.email({
    email: payload.email.trim().toLowerCase(),
    password: payload.password,
  });
  if (result.error) throwAuthError(result.error);

  return { user: await getCurrentProfile() };
}

export async function submitVendorRegistration(
  payload: VendorRegistrationPayload,
): Promise<VendorRegistrationResponse> {
  const result = await registerProfile("vendor", payload);
  if (!result.application) {
    throw new Error("Respons pendaftaran vendor tidak menyertakan status pengajuan.");
  }
  return {
    user: result.user,
    application: result.application,
    verificationRequired: result.verificationRequired ?? false,
    emailSent: result.emailSent ?? false,
  };
}

export async function verifyEmail(payload: { email: string; code: string }) {
  const { data, error } = await neonAuthClient.emailOtp.verifyEmail({
    email: payload.email.trim().toLowerCase(),
    otp: payload.code,
  });
  if (error) throwAuthError(error);
  if (!data) throw new Error("Neon Auth tidak mengonfirmasi verifikasi email.");
  return { message: "Email berhasil diverifikasi. Silakan masuk." };
}

export async function resendVerification(payload: { email: string }) {
  const { error } = await neonAuthClient.emailOtp.sendVerificationOtp({
    email: payload.email.trim().toLowerCase(),
    type: "email-verification",
  });
  if (error) throwAuthError(error);
  return { message: "Jika akun tersebut terdaftar, kode verifikasi akan dikirim ke email." };
}

async function postNeonAuthEndpoint(path: string, payload: unknown) {
  let response: Response;
  try {
    response = await fetch(`/api/auth/${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      cache: "no-store",
    });
  } catch (error) {
    if (error instanceof TypeError) {
      throw new Error("Tidak dapat terhubung ke layanan autentikasi. Coba lagi.");
    }
    throw error;
  }
  const body: unknown = await response.json().catch(() => undefined);
  if (!response.ok) {
    const details = getErrorDetails(body);
    throw new AuthRequestError(
      details.message ?? `Permintaan gagal (HTTP ${response.status}). Coba lagi.`,
      details.code,
    );
  }
  return body;
}

export async function requestPasswordReset(payload: { email: string }) {
  await postNeonAuthEndpoint("request-password-reset", {
    email: payload.email.trim().toLowerCase(),
    redirectTo: `${window.location.origin}/reset-password`,
  });
  return {
    message: "Jika alamat tersebut terdaftar, instruksi reset password akan dikirim ke email.",
  };
}

export async function resetPassword(payload: {
  token: string;
  password: string;
  confirmPassword: string;
}) {
  if (payload.password !== payload.confirmPassword) {
    throw new Error("Konfirmasi password tidak sama.");
  }
  await postNeonAuthEndpoint("reset-password", {
    token: payload.token,
    newPassword: payload.password,
  });
  return { message: "Password berhasil diperbarui. Silakan masuk." };
}
