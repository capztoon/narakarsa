"use client";

import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import Image from "next/image";
import { Camera } from "lucide-react";
import { useRouter } from "next/navigation";
import { Avatar, Button, Card, Input, Spinner } from "@/components/1_atoms";
import { SubPageTemplate } from "@/components/4_templates";
import { useSession } from "@/components/4_templates/SessionContext";
import { useSnackbar } from "@/components/4_templates/SnackbarContext";

interface ProfileOwnerInfo {
  phoneNumber: string;
  city: string | null;
  fullAddress: string | null;
  postalCode: string | null;
  gender: string | null;
  birthDate: string | null;
}

interface EditableBusinessProfile {
  businessName: string;
  category: string;
  city: string | null;
  businessEmail: string | null;
  businessPhone: string | null;
  businessAddress: string | null;
  postalCode: string | null;
  websiteUrl: string | null;
}

interface EditableProfile {
  name: string;
  username: string;
  role: "CUSTOMER" | "VENDOR";
  bio: string | null;
  avatarUrl: string | null;
  isOwner: true;
  ownerInfo: ProfileOwnerInfo;
  vendor: EditableBusinessProfile | null;
}

interface ProfileForm {
  name: string;
  username: string;
  phoneNumber: string;
  bio: string;
  gender: string;
  birthDate: string;
  city: string;
  fullAddress: string;
  businessName: string;
  category: string;
  businessPhone: string;
  businessEmail: string;
  businessCity: string;
  businessAddress: string;
  postalCode: string;
  websiteUrl: string;
}

interface ProfileImageResponse {
  username: string | null;
  avatarUrl: string | null;
  coverUrl: string | null;
}

const EMPTY_FORM: ProfileForm = {
  name: "",
  username: "",
  phoneNumber: "",
  bio: "",
  gender: "UNDISCLOSED",
  birthDate: "",
  city: "",
  fullAddress: "",
  businessName: "",
  category: "",
  businessPhone: "",
  businessEmail: "",
  businessCity: "",
  businessAddress: "",
  postalCode: "",
  websiteUrl: "",
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object";
}

function isNullableString(value: unknown): value is string | null {
  return typeof value === "string" || value === null;
}

function isProfileResponse(value: unknown): value is { profile: EditableProfile } {
  if (!isRecord(value) || !isRecord(value.profile)) return false;
  const profile = value.profile;
  if (
    typeof profile.name !== "string" ||
    typeof profile.username !== "string" ||
    (profile.role !== "CUSTOMER" && profile.role !== "VENDOR") ||
    !isNullableString(profile.bio) ||
    !isNullableString(profile.avatarUrl) ||
    profile.isOwner !== true ||
    !isRecord(profile.ownerInfo)
  ) {
    return false;
  }

  const ownerInfo = profile.ownerInfo;
  if (
    typeof ownerInfo.phoneNumber !== "string" ||
    !isNullableString(ownerInfo.city) ||
    !isNullableString(ownerInfo.fullAddress) ||
    !isNullableString(ownerInfo.postalCode) ||
    !isNullableString(ownerInfo.gender) ||
    !isNullableString(ownerInfo.birthDate)
  ) {
    return false;
  }

  if (profile.role === "CUSTOMER") return profile.vendor === null;
  if (!isRecord(profile.vendor)) return false;
  const vendor = profile.vendor;
  return (
    typeof vendor.businessName === "string" &&
    typeof vendor.category === "string" &&
    isNullableString(vendor.city) &&
    isNullableString(vendor.businessEmail) &&
    isNullableString(vendor.businessPhone) &&
    isNullableString(vendor.businessAddress) &&
    isNullableString(vendor.postalCode) &&
    isNullableString(vendor.websiteUrl)
  );
}

function isProfileImageResponse(value: unknown): value is ProfileImageResponse {
  if (!isRecord(value)) return false;
  return (
    (typeof value.username === "string" || value.username === null) &&
    isNullableString(value.avatarUrl) &&
    isNullableString(value.coverUrl)
  );
}

function getErrorMessage(value: unknown, fallback: string) {
  if (!isRecord(value) || !("error" in value)) return fallback;
  return typeof value.error === "string" ? value.error : fallback;
}

function formFromProfile(profile: EditableProfile): ProfileForm {
  const vendor = profile.vendor;
  return {
    name: profile.name,
    username: profile.username,
    phoneNumber: profile.ownerInfo.phoneNumber,
    bio: profile.bio ?? "",
    gender: profile.ownerInfo.gender ?? "UNDISCLOSED",
    birthDate: profile.ownerInfo.birthDate ?? "",
    city: profile.ownerInfo.city ?? "",
    fullAddress: profile.ownerInfo.fullAddress ?? "",
    businessName: vendor?.businessName ?? "",
    category: vendor?.category ?? "",
    businessPhone: vendor?.businessPhone ?? "",
    businessEmail: vendor?.businessEmail ?? "",
    businessCity: vendor?.city ?? "",
    businessAddress: vendor?.businessAddress ?? "",
    postalCode: vendor?.postalCode ?? "",
    websiteUrl: vendor?.websiteUrl ?? "",
  };
}

export function ProfileEditorPage() {
  const router = useRouter();
  const { user, isLoading: isSessionLoading, setUser } = useSession();
  const { showSnackbar } = useSnackbar();
  const [profile, setProfile] = useState<EditableProfile | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [coverUrl, setCoverUrl] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState<"avatar" | "cover" | null>(null);
  const [loadError, setLoadError] = useState("");
  const [saveError, setSaveError] = useState("");

  useEffect(() => {
    const username = user?.username;
    if (!username) return;
    const requestedUsername = username;

    const controller = new AbortController();
    let active = true;

    async function loadProfile() {
      try {
        const response = await fetch(
          `/api/public-profiles/${encodeURIComponent(requestedUsername)}`,
          { cache: "no-store", signal: controller.signal },
        );
        const body: unknown = await response.json().catch(() => undefined);
        if (!response.ok) {
          throw new Error(getErrorMessage(body, "Profil belum dapat dimuat."));
        }
        if (!isProfileResponse(body)) {
          throw new Error("Data profil yang diterima tidak sesuai.");
        }

        const loadedProfile = body.profile;
        if (loadedProfile.username.toLowerCase() !== requestedUsername.toLowerCase()) {
          throw new Error("Profil yang dimuat bukan milik akun aktif.");
        }
        if (!active) return;
        setProfile(loadedProfile);
        setForm(formFromProfile(loadedProfile));
        setAvatarUrl(loadedProfile.avatarUrl);

        try {
          const imagesResponse = await fetch("/api/storage/profile", {
            cache: "no-store",
            signal: controller.signal,
          });
          const imagesBody: unknown = await imagesResponse.json().catch(() => undefined);
          if (!imagesResponse.ok) {
            throw new Error(getErrorMessage(imagesBody, "Foto profil belum dapat dimuat."));
          }
          if (!isProfileImageResponse(imagesBody)) {
            throw new Error("Data foto profil yang diterima tidak sesuai.");
          }
          if (imagesBody.username !== loadedProfile.username) {
            throw new Error("Foto yang dimuat bukan milik akun aktif.");
          }
          if (active) {
            setAvatarUrl(imagesBody.avatarUrl);
            setCoverUrl(imagesBody.coverUrl);
          }
        } catch (imageError) {
          if (active && !(imageError instanceof Error && imageError.name === "AbortError")) {
            showSnackbar(
              imageError instanceof Error
                ? imageError.message
                : "Foto profil belum dapat dimuat.",
              { variant: "error", appearance: "solid" },
            );
          }
        }
      } catch (error) {
        if (!active || (error instanceof Error && error.name === "AbortError")) return;
        setLoadError(error instanceof Error ? error.message : "Profil belum dapat dimuat.");
      } finally {
        if (active) setIsLoading(false);
      }
    }

    void loadProfile();
    return () => {
      active = false;
      controller.abort();
    };
  }, [showSnackbar, user?.username]);

  const missingUsername = !isSessionLoading && !user?.username;

  function setField<K extends keyof ProfileForm>(field: K, value: ProfileForm[K]) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  async function uploadImage(file: File, image: "avatar" | "cover") {
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      showSnackbar("Pilih gambar JPEG, PNG, atau WebP.", {
        variant: "error",
        appearance: "solid",
      });
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      showSnackbar("Ukuran foto maksimal 5 MB.", {
        variant: "error",
        appearance: "solid",
      });
      return;
    }

    setUploadingImage(image);
    try {
      const response = await fetch(`/api/storage/profile/${image}`, {
        method: "PUT",
        headers: { "Content-Type": file.type },
        body: file,
        cache: "no-store",
      });
      const body: unknown = await response.json().catch(() => undefined);
      if (!response.ok) {
        throw new Error(
          getErrorMessage(body, `Foto ${image === "avatar" ? "profil" : "sampul"} belum dapat disimpan.`),
        );
      }
      if (!isRecord(body) || typeof body.url !== "string") {
        throw new Error("Server tidak mengirim alamat foto yang valid.");
      }
      if (image === "avatar") setAvatarUrl(body.url);
      else setCoverUrl(body.url);
      showSnackbar(
        `Foto ${image === "avatar" ? "profil" : "sampul"} berhasil diperbarui.`,
        { variant: "success", appearance: "solid" },
      );
    } catch (error) {
      showSnackbar(
        error instanceof Error
          ? error.message
          : `Foto ${image === "avatar" ? "profil" : "sampul"} belum dapat disimpan.`,
        { variant: "error", appearance: "solid" },
      );
    } finally {
      setUploadingImage(null);
    }
  }

  function handleImageSelection(
    image: "avatar" | "cover",
    event: ChangeEvent<HTMLInputElement>,
  ) {
    const file = event.target.files?.[0];
    if (file) void uploadImage(file, image);
    event.target.value = "";
  }

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!profile || !user) return;
    setSaveError("");
    setIsSaving(true);

    const payload = {
      name: form.name,
      username: form.username,
      phoneNumber: form.phoneNumber,
      bio: form.bio,
      ...(profile.role === "CUSTOMER"
        ? {
            customer: {
              gender: form.gender,
              birthDate: form.birthDate,
              city: form.city,
              fullAddress: form.fullAddress,
            },
          }
        : {
            business: {
              businessName: form.businessName,
              category: form.category,
              businessPhone: form.businessPhone,
              businessEmail: form.businessEmail,
              city: form.businessCity,
              fullAddress: form.businessAddress,
              postalCode: form.postalCode,
              websiteUrl: form.websiteUrl,
            },
          }),
    };

    try {
      const response = await fetch(
        `/api/public-profiles/${encodeURIComponent(profile.username)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
          cache: "no-store",
        },
      );
      const body: unknown = await response.json().catch(() => undefined);
      if (!response.ok) {
        throw new Error(getErrorMessage(body, "Profil belum dapat disimpan."));
      }
      if (
        !isRecord(body) ||
        typeof body.name !== "string" ||
        typeof body.username !== "string"
      ) {
        throw new Error("Respons penyimpanan profil tidak sesuai.");
      }

      const updatedName = body.name;
      const updatedUsername = body.username;
      setForm((current) => ({
        ...current,
        name: updatedName,
        username: updatedUsername,
      }));
      setProfile((current) =>
        current
          ? { ...current, name: updatedName, username: updatedUsername }
          : current,
      );
      setUser({ ...user, name: updatedName, username: updatedUsername });
      showSnackbar("Profil berhasil diperbarui.", {
        variant: "success",
        appearance: "solid",
      });
      router.refresh();
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Profil belum dapat disimpan.";
      setSaveError(message);
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <SubPageTemplate
      title="Edit profil"
      subtitle="Perbarui informasi yang tampil di profilmu."
      fallbackHref="/you"
    >
      {isSessionLoading || (!missingUsername && isLoading) ? (
        <div className="flex min-h-48 items-center justify-center gap-2 text-sm text-on-surface-muted" role="status">
          <Spinner />
          Memuat profil...
        </div>
      ) : missingUsername || loadError || !profile ? (
        <Card variant="outlined" className="p-5">
          <p className="text-sm text-danger" role="alert">
            {loadError ||
              (missingUsername
                ? "Username akun tidak tersedia. Coba masuk kembali."
                : "Profil belum dapat dimuat.")}
          </p>
        </Card>
      ) : (
        <form className="mx-auto max-w-3xl space-y-4" onSubmit={saveProfile}>
          <Card variant="outlined" className="overflow-hidden p-0">
            <div className="relative h-32 bg-gradient-to-r from-[#d3e3fd] via-[#e8f0fe] to-[#fce8b2] sm:h-44">
              {coverUrl && (
                <Image
                  src={coverUrl}
                  alt="Foto sampul profil"
                  fill
                  unoptimized
                  className="object-cover"
                />
              )}
              <label
                htmlFor="profile-cover-upload"
                className="absolute bottom-3 right-3 inline-flex h-9 cursor-pointer items-center gap-2 rounded-full bg-white px-3 text-xs font-medium text-on-surface shadow-sm transition hover:bg-surface-high"
              >
                {uploadingImage === "cover" ? (
                  <Spinner />
                ) : (
                  <Camera className="size-4" aria-hidden="true" />
                )}
                Ganti sampul
              </label>
              <input
                id="profile-cover-upload"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="sr-only"
                disabled={uploadingImage !== null}
                onChange={(event) => handleImageSelection("cover", event)}
              />
            </div>
            <div className="flex flex-wrap items-center gap-4 p-4 sm:p-5">
              <div className="relative shrink-0">
                <Avatar
                  src={avatarUrl}
                  name={form.name || profile.name}
                  size="lg"
                  className="h-20 w-20 border-4 border-white text-xl"
                />
                <label
                  htmlFor="profile-avatar-upload"
                  title="Ganti foto profil"
                  className="absolute bottom-0 right-0 grid size-8 cursor-pointer place-items-center rounded-full border-2 border-white bg-surface-high text-on-surface transition hover:bg-tonal"
                >
                  {uploadingImage === "avatar" ? (
                    <Spinner />
                  ) : (
                    <Camera className="size-4" aria-hidden="true" />
                  )}
                  <span className="sr-only">Ganti foto profil</span>
                </label>
                <input
                  id="profile-avatar-upload"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="sr-only"
                  disabled={uploadingImage !== null}
                  onChange={(event) => handleImageSelection("avatar", event)}
                />
              </div>
              <div className="min-w-0 flex-1">
                <p className="break-words text-base font-semibold text-on-surface">
                  {form.name || profile.name}
                </p>
                <p className="mt-1 break-all text-sm text-on-surface-muted">
                  @{form.username || profile.username}
                </p>
                <p className="mt-2 text-xs text-on-surface-muted">
                  JPEG, PNG, atau WebP; maksimal 5 MB.
                </p>
              </div>
            </div>
          </Card>

          <Card variant="outlined" className="space-y-4 p-4 sm:p-6">
            <div>
              <h2 className="text-base font-semibold text-on-surface">Informasi akun</h2>
              <p className="mt-1 text-xs leading-5 text-on-surface-muted">
                Email login tidak dapat diubah dari halaman ini.
              </p>
            </div>
            <Input
              id="profile-name"
              label="Nama lengkap"
              value={form.name}
              onChange={(event) => setField("name", event.target.value)}
              required
              minLength={1}
              maxLength={80}
              autoComplete="name"
            />
            <Input
              id="profile-username"
              label="Username"
              value={form.username}
              onChange={(event) => setField("username", event.target.value)}
              required
              minLength={3}
              maxLength={30}
              pattern="[A-Za-z0-9._]+"
              autoComplete="username"
              feedback={<span className="text-xs text-on-surface-muted">Huruf, angka, titik, dan garis bawah.</span>}
            />
            <Input
              id="profile-phone"
              label="Nomor HP"
              type="tel"
              value={form.phoneNumber}
              onChange={(event) => setField("phoneNumber", event.target.value)}
              required
              pattern="\\+[1-9][0-9]{7,14}"
              placeholder="+6281234567890"
              autoComplete="tel"
            />
            <div className="space-y-1.5">
              <label htmlFor="profile-bio" className="block px-1 text-xs font-medium text-on-surface-muted">
                Tentang
              </label>
              <textarea
                id="profile-bio"
                value={form.bio}
                onChange={(event) => setField("bio", event.target.value)}
                maxLength={2000}
                rows={4}
                className="w-full resize-y rounded-xl border border-outline-strong/50 bg-white px-4 py-3 text-sm text-on-surface focus:border-2 focus:border-primary focus:outline-none"
              />
            </div>
          </Card>

          {profile.role === "CUSTOMER" ? (
            <Card variant="outlined" className="space-y-4 p-4 sm:p-6">
              <div>
                <h2 className="text-base font-semibold text-on-surface">Informasi pribadi</h2>
                <p className="mt-1 text-xs text-on-surface-muted">
                  Informasi ini membantu mengelola pesanan dan profilmu.
                </p>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label htmlFor="profile-gender" className="block px-1 text-xs font-medium text-on-surface-muted">
                    Gender
                  </label>
                  <select
                    id="profile-gender"
                    value={form.gender}
                    onChange={(event) => setField("gender", event.target.value)}
                    required
                    className="h-11 w-full rounded-xl border border-outline-strong/50 bg-white px-4 text-sm text-on-surface focus:border-2 focus:border-primary focus:outline-none"
                  >
                    <option value="UNDISCLOSED">Tidak ingin menyebutkan</option>
                    <option value="FEMALE">Perempuan</option>
                    <option value="MALE">Laki-laki</option>
                  </select>
                </div>
                <Input
                  id="profile-birth-date"
                  label="Tanggal lahir"
                  type="date"
                  value={form.birthDate}
                  onChange={(event) => setField("birthDate", event.target.value)}
                  max={new Date().toISOString().slice(0, 10)}
                />
              </div>
              <Input
                id="profile-city"
                label="Kota domisili"
                value={form.city}
                onChange={(event) => setField("city", event.target.value)}
                required
                maxLength={100}
                autoComplete="address-level2"
              />
              <div className="space-y-1.5">
                <label htmlFor="profile-address" className="block px-1 text-xs font-medium text-on-surface-muted">
                  Alamat lengkap
                </label>
                <textarea
                  id="profile-address"
                  value={form.fullAddress}
                  onChange={(event) => setField("fullAddress", event.target.value)}
                  required
                  minLength={5}
                  maxLength={2000}
                  rows={3}
                  autoComplete="street-address"
                  className="w-full resize-y rounded-xl border border-outline-strong/50 bg-white px-4 py-3 text-sm text-on-surface focus:border-2 focus:border-primary focus:outline-none"
                />
              </div>
            </Card>
          ) : (
            <Card variant="outlined" className="space-y-4 p-4 sm:p-6">
              <div>
                <h2 className="text-base font-semibold text-on-surface">Informasi bisnis</h2>
                <p className="mt-1 text-xs text-on-surface-muted">
                  Perubahan kontak bisnis akan tampil di profil vendor.
                </p>
              </div>
              <Input
                id="business-name"
                label="Nama bisnis"
                value={form.businessName}
                onChange={(event) => setField("businessName", event.target.value)}
                required
                minLength={2}
                maxLength={255}
              />
              <Input
                id="business-category"
                label="Kategori bisnis"
                value={form.category}
                onChange={(event) => setField("category", event.target.value)}
                required
                maxLength={100}
              />
              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  id="business-phone"
                  label="Nomor HP bisnis"
                  type="tel"
                  value={form.businessPhone}
                  onChange={(event) => setField("businessPhone", event.target.value)}
                  required
                  pattern="\\+[1-9][0-9]{7,14}"
                  placeholder="+6281234567890"
                />
                <Input
                  id="business-email"
                  label="Email bisnis"
                  type="email"
                  value={form.businessEmail}
                  onChange={(event) => setField("businessEmail", event.target.value)}
                  required
                  maxLength={254}
                />
              </div>
              <Input
                id="business-city"
                label="Kota bisnis"
                value={form.businessCity}
                onChange={(event) => setField("businessCity", event.target.value)}
                required
                maxLength={100}
              />
              <div className="space-y-1.5">
                <label htmlFor="business-address" className="block px-1 text-xs font-medium text-on-surface-muted">
                  Alamat bisnis
                </label>
                <textarea
                  id="business-address"
                  value={form.businessAddress}
                  onChange={(event) => setField("businessAddress", event.target.value)}
                  required
                  minLength={5}
                  maxLength={2000}
                  rows={3}
                  className="w-full resize-y rounded-xl border border-outline-strong/50 bg-white px-4 py-3 text-sm text-on-surface focus:border-2 focus:border-primary focus:outline-none"
                />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  id="business-postal-code"
                  label="Kode pos"
                  value={form.postalCode}
                  onChange={(event) => setField("postalCode", event.target.value)}
                  maxLength={10}
                />
                <Input
                  id="business-website"
                  label="Website"
                  type="url"
                  value={form.websiteUrl}
                  onChange={(event) => setField("websiteUrl", event.target.value)}
                  maxLength={2048}
                  placeholder="https://contoh.com"
                />
              </div>
            </Card>
          )}

          {saveError && (
            <p className="rounded-xl bg-danger/5 px-4 py-3 text-sm text-danger" role="alert">
              {saveError}
            </p>
          )}
          <div className="flex flex-col-reverse justify-end gap-2 sm:flex-row">
            <Button
              type="button"
              variant="outlined"
              disabled={isSaving || uploadingImage !== null}
              onClick={() => router.push("/you")}
            >
              Batal
            </Button>
            <Button type="submit" disabled={isSaving || uploadingImage !== null}>
              {isSaving && <Spinner className="border-white border-t-transparent" />}
              Simpan perubahan
            </Button>
          </div>
        </form>
      )}
    </SubPageTemplate>
  );
}
