"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import { ArrowLeft, ArrowRight, ImagePlus, MapPin } from "lucide-react";
import { isValidPhoneNumber } from "libphonenumber-js";
import {
  Avatar,
  Button,
  DatePickerInput,
  FieldFeedback,
  Input,
  PhoneInput,
  Select,
  Spinner,
  Textarea,
} from "@/components/1_atoms";
import { PasswordInput } from "@/components/2_molecules";
import {
  AddressMapPicker,
  type AddressMapSelection,
} from "@/components/2_molecules/AddressMapPicker";
import { AuthPageTemplate } from "@/components/4_templates";
import {
  submitAuth,
  submitVendorRegistration,
  type AuthUser,
  type CustomerRegistrationPayload,
  type VendorRegistrationPayload,
} from "@/services/auth.service";
import {
  validateEmail,
  validatePassword,
} from "@/lib/validation";
import { savePendingRegistrationAvatar } from "@/lib/pending-registration-avatar";
import { useSnackbar } from "@/components/4_templates/SnackbarContext";

type RegistrationKind = "customer" | "vendor";
type Gender = CustomerRegistrationPayload["gender"];

interface RegistrationFields {
  name: string;
  username: string;
  gender: Gender | "";
  birthDate: string;
  phoneNumber: string;
  fullAddress: string;
  city: string;
  postalCode: string;
  latitude: number | null;
  longitude: number | null;
  bio: string;
  email: string;
  password: string;
  confirmPassword: string;
  businessName: string;
  category: string;
  businessPhone: string;
  businessEmail: string;
  businessAddress: string;
  businessCity: string;
  businessPostalCode: string;
  description: string;
  websiteUrl: string;
}

const INITIAL_FIELDS: RegistrationFields = {
  name: "",
  username: "",
  gender: "",
  birthDate: "",
  phoneNumber: "",
  fullAddress: "",
  city: "",
  postalCode: "",
  latitude: null,
  longitude: null,
  bio: "",
  email: "",
  password: "",
  confirmPassword: "",
  businessName: "",
  category: "",
  businessPhone: "",
  businessEmail: "",
  businessAddress: "",
  businessCity: "",
  businessPostalCode: "",
  description: "",
  websiteUrl: "",
};

const GENDER_OPTIONS: { value: Gender; label: string }[] = [
  { value: "FEMALE", label: "Perempuan" },
  { value: "MALE", label: "Laki-laki" },
  { value: "UNDISCLOSED", label: "Memilih tidak menyebutkan" },
];

const VENDOR_CATEGORIES = [
  "Dekorasi",
  "Katering",
  "Fotografi",
  "Musik & hiburan",
  "Venue",
  "Wedding organizer",
  "Undangan",
  "Lainnya",
];

function isValidUsername(username: string, name: string) {
  const normalizedUsername = username.trim().toLowerCase();
  return (
    normalizedUsername.length >= 3 &&
    normalizedUsername.length <= 30 &&
    /^[a-zA-Z0-9._]+$/.test(normalizedUsername) &&
    normalizedUsername !== name.trim().toLowerCase()
  );
}

function isValidWebsite(value: string) {
  if (!value.trim()) return true;
  try {
    const url = new URL(value.trim());
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

export default function RegistrationFormPage({
  kind,
}: {
  kind: RegistrationKind;
}) {
  const router = useRouter();
  const isVendor = kind === "vendor";
  const steps = isVendor
    ? ["Data pemilik", "Profil usaha", "Keamanan akun"]
    : ["Data pribadi", "Profil publik", "Keamanan akun"];
  const [step, setStep] = useState(1);
  const [fields, setFields] = useState(INITIAL_FIELDS);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [avatarFileName, setAvatarFileName] = useState("");
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [pending, setPending] = useState(false);
  const [isAddressMapOpen, setIsAddressMapOpen] = useState(false);
  const [registeredUser, setRegisteredUser] = useState<AuthUser | null>(null);
  const [registeredEmailSent, setRegisteredEmailSent] = useState(true);
  const [showValidation, setShowValidation] = useState(false);
  const [touchedFields, setTouchedFields] = useState<
    Partial<Record<keyof RegistrationFields, boolean>>
  >({});
  const { showSnackbar } = useSnackbar();
  const firstPasswordError = validatePassword(fields.password)[0];

  useEffect(() => {
    return () => {
      if (avatarPreview) URL.revokeObjectURL(avatarPreview);
    };
  }, [avatarPreview]);

  function updateField<Key extends keyof RegistrationFields>(
    key: Key,
    value: RegistrationFields[Key],
  ) {
    setFields((current) => ({ ...current, [key]: value }));
    setTouchedFields((current) => ({ ...current, [key]: true }));
  }

  function selectDomicileAddress(selection: AddressMapSelection) {
    setFields((current) => ({
      ...current,
      fullAddress: selection.fullAddress,
      city: selection.city,
      postalCode: selection.postalCode,
      latitude: selection.latitude,
      longitude: selection.longitude,
    }));
    setTouchedFields((current) => ({ ...current, fullAddress: true }));
    setIsAddressMapOpen(false);
  }

  function getFieldFeedback(
    key: keyof RegistrationFields,
    valid: boolean,
    invalidMessage: string,
    validMessage: string,
  ) {
    if (!showValidation && !touchedFields[key]) return undefined;
    return (
      <FieldFeedback
        status={valid ? "success" : "error"}
        message={valid ? validMessage : invalidMessage}
      />
    );
  }

  function getStepErrors(targetStep: number) {
    const errors: string[] = [];

    if (targetStep === 1) {
      if (!fields.name.trim()) errors.push("Nama lengkap wajib diisi.");
      if (!isValidPhoneNumber(fields.phoneNumber)) errors.push("Masukkan nomor HP yang valid.");

      if (isVendor) {
        if (!isValidUsername(fields.username, fields.name)) {
          errors.push("Username minimal 3 karakter dan harus sesuai format yang ditentukan.");
        }
      } else {
        if (!fields.gender) errors.push("Pilih jenis kelamin untuk melanjutkan.");
        if (!fields.birthDate) errors.push("Tanggal lahir wajib diisi dengan tanggal yang valid.");
        if (!fields.fullAddress.trim()) errors.push("Alamat domisili wajib diisi.");
      }
    } else if (targetStep === 2) {
      if (isVendor) {
        if (!fields.businessName.trim()) errors.push("Nama usaha wajib diisi.");
        if (!fields.category) errors.push("Pilih kategori layanan.");
        if (!isValidPhoneNumber(fields.businessPhone)) {
          errors.push("Masukkan nomor kontak usaha yang valid.");
        }
        if (!validateEmail(fields.businessEmail)) errors.push("Masukkan email usaha yang valid.");
        if (!fields.businessAddress.trim()) errors.push("Alamat usaha wajib diisi.");
        if (!fields.businessCity.trim()) errors.push("Kota/kabupaten wajib diisi.");
        if (!isValidWebsite(fields.websiteUrl)) errors.push("Masukkan alamat website yang valid.");
      } else if (!isValidUsername(fields.username, fields.name)) {
        errors.push("Username minimal 3 karakter dan harus sesuai format yang ditentukan.");
      }
    } else {
      if (!validateEmail(fields.email)) errors.push("Masukkan alamat email yang valid.");
      if (firstPasswordError) {
        errors.push(`Password belum memenuhi: ${firstPasswordError.toLowerCase()}.`);
      }
      if (!fields.confirmPassword || fields.password !== fields.confirmPassword) {
        errors.push("Konfirmasi password wajib diisi dan harus sama.");
      }
    }

    return errors;
  }

  function handlePhotoChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      showSnackbar("Pilih foto JPEG, PNG, atau WebP untuk profil.", {
        variant: "error",
        appearance: "solid",
      });
      event.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      showSnackbar("Ukuran foto maksimal 5 MB.", {
        variant: "error",
        appearance: "solid",
      });
      event.target.value = "";
      return;
    }

    setAvatarPreview(URL.createObjectURL(file));
    setAvatarFileName(file.name);
    setAvatarFile(file);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const stepErrors = getStepErrors(step);
    if (stepErrors.length) {
      setShowValidation(true);
      showSnackbar(stepErrors[0], { variant: "error", appearance: "solid" });
      return;
    }

    setShowValidation(false);

    if (step < 3) {
      setStep((current) => current + 1);
      return;
    }

    setPending(true);
    try {
      let verificationEmailSent = false;
      let verificationRequired = true;
      let createdUser: AuthUser | null = null;
      if (isVendor) {
        const payload: VendorRegistrationPayload = {
          name: fields.name.trim(),
          username: fields.username.trim(),
          phoneNumber: fields.phoneNumber.trim(),
          email: fields.email.trim(),
          password: fields.password,
          confirmPassword: fields.confirmPassword,
          businessName: fields.businessName.trim(),
          category: fields.category,
          businessPhone: fields.businessPhone.trim(),
          businessEmail: fields.businessEmail.trim(),
          businessAddress: fields.businessAddress.trim(),
          businessCity: fields.businessCity.trim(),
          ...(fields.businessPostalCode.trim()
            ? { businessPostalCode: fields.businessPostalCode.trim() }
            : {}),
          ...(fields.description.trim()
            ? { description: fields.description.trim() }
            : {}),
          ...(fields.websiteUrl.trim()
            ? { websiteUrl: fields.websiteUrl.trim() }
            : {}),
        };
        const result = await submitVendorRegistration(payload);
        createdUser = result.user;
        setRegisteredUser(result.user);
        verificationEmailSent = result.emailSent;
        verificationRequired = result.verificationRequired;
      } else {
        if (!fields.gender) {
          setShowValidation(true);
          setStep(1);
          showSnackbar("Pilih jenis kelamin untuk melanjutkan.", {
            variant: "error",
            appearance: "solid",
          });
          return;
        }

        const payload: CustomerRegistrationPayload = {
          name: fields.name.trim(),
          username: fields.username.trim(),
          gender: fields.gender,
          birthDate: fields.birthDate,
          phoneNumber: fields.phoneNumber.trim(),
          address: {
            fullAddress: fields.fullAddress.trim(),
            city: fields.city,
            ...(fields.postalCode.trim()
              ? { postalCode: fields.postalCode.trim() }
              : {}),
            ...(fields.latitude !== null && fields.longitude !== null
              ? { latitude: fields.latitude, longitude: fields.longitude }
              : {}),
          },
          ...(fields.bio.trim() ? { bio: fields.bio.trim() } : {}),
          email: fields.email.trim(),
          password: fields.password,
          confirmPassword: fields.confirmPassword,
        };
        const result = await submitAuth("register", payload);
        createdUser = result.user;
        setRegisteredUser(result.user);
        verificationEmailSent = result.emailSent === true;
        verificationRequired = result.verificationRequired === true;
      }

      let avatarSaveError: string | null = null;
      if (avatarFile && createdUser) {
        try {
          await savePendingRegistrationAvatar(createdUser.email, avatarFile);
        } catch (error) {
          console.error("Unable to save the pending registration avatar.", error);
          avatarSaveError =
            error instanceof Error
              ? error.message
              : "Foto profil belum dapat disiapkan untuk diunggah nanti.";
        }
      }

      if (!verificationRequired) {
        setFields((current) => ({ ...current, password: "", confirmPassword: "" }));
        showSnackbar(
          avatarFile
            ? avatarSaveError
              ? `Akun berhasil dibuat, tetapi foto profil belum tersimpan: ${avatarSaveError}`
              : "Akun berhasil dibuat. Foto profil akan diunggah setelah kamu masuk."
            : "Akun berhasil dibuat. Silakan masuk.",
          {
          variant: avatarSaveError ? "error" : "success",
          appearance: "solid",
          },
        );
        router.replace("/login");
        return;
      }

      setRegisteredEmailSent(verificationEmailSent);
      setFields((current) => ({ ...current, password: "", confirmPassword: "" }));
      const verificationMessage = verificationEmailSent
        ? "Kode verifikasi sudah dikirim ke emailmu."
        : "Akun dibuat, tetapi email belum terkirim. Kamu bisa meminta kode baru.";
      const avatarMessage = avatarFile
        ? avatarSaveError
          ? ` Foto profil belum tersimpan untuk diunggah otomatis: ${avatarSaveError}`
          : " Foto profil akan diunggah otomatis setelah email diverifikasi dan kamu masuk."
        : "";
      showSnackbar(`${verificationMessage}${avatarMessage}`, {
          variant: verificationEmailSent && !avatarSaveError ? "success" : "error",
          appearance: "solid",
      });
      const email = fields.email.trim();
      router.push(
        `/verify-email?email=${encodeURIComponent(email)}&sent=${verificationEmailSent ? "1" : "0"}`,
      );
    } catch (submitError) {
      showSnackbar(
        submitError instanceof Error
          ? submitError.message
          : "Pendaftaran gagal. Periksa kembali data dan coba lagi.",
        { variant: "error", appearance: "solid" },
      );
    } finally {
      setPending(false);
    }
  }

  return (
    <AuthPageTemplate
      size="wide"
      footer={
        registeredUser ? null : (
          <div className="space-y-2">
            <p>
              Sudah punya akun?{" "}
              <Link
                href="/login"
                className="font-semibold text-primary underline-offset-4 hover:underline"
              >
                Masuk
              </Link>
            </p>
            <p>
              {isVendor ? "Ingin mendaftar sebagai customer?" : "Punya usaha layanan acara?"}{" "}
              <Link
                href={isVendor ? "/register" : "/register/vendor"}
                className="font-semibold text-primary underline-offset-4 hover:underline"
              >
                {isVendor ? "Daftar customer" : "Daftar sebagai vendor"}
              </Link>
            </p>
          </div>
        )
      }
    >
      {registeredUser ? (
        <div className="py-2" role="status" aria-live="polite">
          <p className="text-sm font-medium text-primary">
            {isVendor ? "Akun vendor dibuat" : "Pendaftaran berhasil"}
          </p>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight text-on-surface">
            Verifikasi alamat emailmu.
          </h1>
          <p className="mt-2 text-sm leading-6 text-on-surface-muted">
            {registeredEmailSent
              ? isVendor
                ? "Verifikasi email untuk melanjutkan pengajuan. Toko akan aktif setelah pengajuan disetujui tim Narakarsa."
                : "Masukkan kode enam digit yang kami kirim untuk mengaktifkan akunmu."
              : "Email belum berhasil dikirim. Gunakan tombol kirim ulang pada halaman verifikasi untuk mendapatkan kode baru."}
          </p>
          <p className="mt-4 rounded-xl bg-surface px-4 py-3 text-sm text-on-surface">
            {registeredUser.email}
          </p>
          <Link
            href={`/verify-email?email=${encodeURIComponent(registeredUser.email)}`}
            className="mt-6 block"
          >
            <Button size="lg" className="w-full">
              Verifikasi email <ArrowRight size={17} />
            </Button>
          </Link>
        </div>
      ) : (
        <>
          <header className="mb-6">
            <p className="text-sm font-medium text-primary">Mulai bersama NARAKARSA</p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight text-on-surface">
              {isVendor ? "Daftar sebagai vendor" : "Buat akun customer"}
            </h1>
            <p className="mt-2 text-sm leading-6 text-on-surface-muted">
              {isVendor
                ? "Ceritakan tentang pemilik dan usahamu. Pengajuan akan ditinjau sebelum toko aktif."
                : "Isi tiga tahap singkat untuk membuat akun dan profilmu."}
            </p>
          </header>

          <ol
            aria-label="Tahap pendaftaran"
            className="mb-6 grid grid-cols-3 gap-2"
          >
            {steps.map((label, index) => {
              const stepNumber = index + 1;
              const isComplete = stepNumber < step;
              const isCurrent = stepNumber === step;
              return (
                <li
                  key={label}
                  aria-current={isCurrent ? "step" : undefined}
                  className={`border-t-2 pt-2 text-xs ${
                    isCurrent || isComplete
                      ? "border-primary font-medium text-primary"
                      : "border-outline text-on-surface-muted"
                  }`}
                >
                  <span className="mr-1">{String(stepNumber).padStart(2, "0")}</span>
                  {label}
                </li>
              );
            })}
          </ol>

          <form onSubmit={handleSubmit} noValidate className="space-y-5">
            {step === 1 && (
              <section aria-labelledby="registration-step-title" className="space-y-4">
                <h2 id="registration-step-title" className="text-base font-semibold text-on-surface">
                  {isVendor ? "Data pemilik usaha" : "Data pribadi"}
                </h2>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Input
                    id="full-name"
                    label="Nama lengkap"
                    autoComplete="name"
                    placeholder="Nama sesuai identitas"
                    value={fields.name}
                    onChange={(event) => updateField("name", event.target.value)}
                    feedback={getFieldFeedback(
                      "name",
                      !!fields.name.trim(),
                      "Nama lengkap wajib diisi.",
                      "Nama lengkap sudah terisi.",
                    )}
                    required
                    maxLength={80}
                  />
                  {isVendor ? (
                    <PhoneInput
                      id="owner-phone"
                      label="Nomor HP pemilik"
                      autoComplete="tel"
                      value={fields.phoneNumber}
                      onChange={(value) => updateField("phoneNumber", value)}
                      feedback={getFieldFeedback(
                        "phoneNumber",
                        isValidPhoneNumber(fields.phoneNumber),
                        "Masukkan nomor HP yang valid.",
                        "Nomor HP valid.",
                      )}
                      required
                    />
                  ) : (
                    <>
                      <Select
                        id="gender"
                        label="Jenis kelamin"
                        aria-label="Jenis kelamin"
                        value={fields.gender || null}
                        options={GENDER_OPTIONS}
                        placeholder="Pilih Jenis Kelamin"
                        onValueChange={(value) => updateField("gender", value)}
                        required
                        feedback={getFieldFeedback(
                          "gender",
                          !!fields.gender,
                          "Pilih jenis kelamin untuk melanjutkan.",
                          "Jenis kelamin sudah dipilih.",
                        )}
                      />
                      <DatePickerInput
                        id="birth-date"
                        label="Tanggal lahir"
                        autoComplete="bday"
                        value={fields.birthDate}
                        onChange={(value) => updateField("birthDate", value)}
                        feedback={getFieldFeedback(
                          "birthDate",
                          !!fields.birthDate,
                          "Tanggal lahir wajib diisi dengan tanggal yang valid.",
                          "Tanggal lahir valid.",
                        )}
                        required
                      />
                      <PhoneInput
                        id="customer-phone"
                        label="Nomor HP"
                        autoComplete="tel"
                        value={fields.phoneNumber}
                        onChange={(value) => updateField("phoneNumber", value)}
                        feedback={getFieldFeedback(
                          "phoneNumber",
                          isValidPhoneNumber(fields.phoneNumber),
                          "Masukkan nomor HP yang valid.",
                          "Nomor HP valid.",
                        )}
                        required
                      />
                    </>
                  )}
                  {isVendor && (
                    <Input
                      id="vendor-username"
                      label="Username"
                      autoComplete="username"
                      leadingAddon={<span aria-hidden="true">@</span>}
                      placeholder="contoh: ruangcerita"
                      value={fields.username}
                      onChange={(event) =>
                        updateField("username", event.target.value.replace(/^@+/, ""))
                      }
                      feedback={getFieldFeedback(
                        "username",
                        isValidUsername(fields.username, fields.name),
                        "Username minimal 3 karakter, tidak boleh sama dengan nama, dan hanya boleh memakai huruf, angka, titik, atau garis bawah.",
                        "Format username valid.",
                      )}
                      required
                      minLength={3}
                      maxLength={30}
                    />
                  )}
                </div>
                {isVendor && (
                  <p className="-mt-2 px-1 text-xs text-on-surface-muted">
                    Username tidak boleh sama dengan nama lengkap dan hanya dapat memakai huruf,
                    angka, titik, atau garis bawah.
                  </p>
                )}
                {!isVendor && (
                  <>
                    <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_9rem]">
                      <Textarea
                        id="domicile-address"
                        label="Alamat domisili"
                        autoComplete="street-address"
                        placeholder="Nama jalan, nomor rumah, RT/RW, dan kelurahan"
                        value={fields.fullAddress}
                        onChange={(event) => {
                          setFields((current) => ({
                            ...current,
                            fullAddress: event.target.value,
                            city: "",
                            latitude: null,
                            longitude: null,
                          }));
                          setTouchedFields((current) => ({ ...current, fullAddress: true }));
                        }}
                        trailingAction={
                          <button
                            type="button"
                            aria-label="Pilih alamat di peta"
                            title="Pilih alamat di peta"
                            onClick={() => setIsAddressMapOpen(true)}
                            className="grid size-9 place-items-center rounded-lg text-on-surface-muted transition hover:bg-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                          >
                            <MapPin className="size-[18px]" aria-hidden="true" />
                          </button>
                        }
                        feedback={getFieldFeedback(
                          "fullAddress",
                          !!fields.fullAddress.trim(),
                          "Alamat domisili wajib diisi.",
                          "Alamat domisili sudah terisi.",
                        )}
                        required
                        maxLength={2000}
                        rows={1}
                        className="min-h-12 pr-12"
                      />
                      <Input
                        id="domicile-postal-code"
                        label="Kode pos"
                        autoComplete="postal-code"
                        placeholder="Contoh: 40123"
                        value={fields.postalCode}
                        onChange={(event) => updateField("postalCode", event.target.value)}
                        maxLength={10}
                        inputMode="numeric"
                      />
                    </div>
                  </>
                )}
              </section>
            )}

            {step === 2 && (
              <section aria-labelledby="registration-step-title" className="space-y-4">
                <h2 id="registration-step-title" className="text-base font-semibold text-on-surface">
                  {isVendor ? "Profil usaha" : "Profil publik"}
                </h2>
                {isVendor ? (
                  <>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <Input
                        id="business-name"
                        label="Nama usaha"
                        autoComplete="organization"
                        placeholder="Contoh: Ruang Cerita"
                        value={fields.businessName}
                        onChange={(event) => updateField("businessName", event.target.value)}
                        feedback={getFieldFeedback(
                          "businessName",
                          !!fields.businessName.trim(),
                          "Nama usaha wajib diisi.",
                          "Nama usaha sudah terisi.",
                        )}
                        required
                        maxLength={255}
                      />
                      <Select
                        id="business-category"
                        label="Kategori layanan"
                        aria-label="Kategori layanan"
                        value={fields.category || null}
                        options={VENDOR_CATEGORIES.map((category) => ({
                          value: category,
                          label: category,
                        }))}
                        placeholder="Pilih kategori"
                        onValueChange={(value) => updateField("category", value)}
                        required
                        feedback={getFieldFeedback(
                          "category",
                          !!fields.category,
                          "Pilih kategori layanan.",
                          "Kategori layanan sudah dipilih.",
                        )}
                      />
                      <PhoneInput
                        id="business-phone"
                        label="Nomor kontak usaha"
                        autoComplete="tel"
                        value={fields.businessPhone}
                        onChange={(value) => updateField("businessPhone", value)}
                        feedback={getFieldFeedback(
                          "businessPhone",
                          isValidPhoneNumber(fields.businessPhone),
                          "Masukkan nomor kontak usaha yang valid.",
                          "Nomor kontak usaha valid.",
                        )}
                        required
                      />
                      <Input
                        id="business-email"
                        label="Email usaha"
                        type="email"
                        autoComplete="email"
                        placeholder="halo@usahamu.id"
                        value={fields.businessEmail}
                        onChange={(event) => updateField("businessEmail", event.target.value)}
                        feedback={getFieldFeedback(
                          "businessEmail",
                          validateEmail(fields.businessEmail),
                          "Masukkan alamat email usaha yang valid.",
                          "Email usaha valid.",
                        )}
                        required
                        maxLength={254}
                      />
                    </div>
                    <Textarea
                      id="business-address"
                      label="Alamat usaha"
                      autoComplete="street-address"
                      placeholder="Alamat lengkap lokasi usaha"
                      value={fields.businessAddress}
                      onChange={(event) => updateField("businessAddress", event.target.value)}
                      feedback={getFieldFeedback(
                        "businessAddress",
                        !!fields.businessAddress.trim(),
                        "Alamat usaha wajib diisi.",
                        "Alamat usaha sudah terisi.",
                      )}
                      required
                      maxLength={2000}
                      rows={2}
                    />
                    <div className="grid gap-4 sm:grid-cols-2">
                      <Input
                        id="business-city"
                        label="Kota/kabupaten"
                        autoComplete="address-level2"
                        placeholder="Contoh: Bandung"
                        value={fields.businessCity}
                        onChange={(event) => updateField("businessCity", event.target.value)}
                        feedback={getFieldFeedback(
                          "businessCity",
                          !!fields.businessCity.trim(),
                          "Kota/kabupaten wajib diisi.",
                          "Kota/kabupaten sudah terisi.",
                        )}
                        required
                        maxLength={100}
                      />
                      <Input
                        id="business-postal-code"
                        label="Kode pos"
                        autoComplete="postal-code"
                        placeholder="Contoh: 40123"
                        value={fields.businessPostalCode}
                        onChange={(event) =>
                          updateField("businessPostalCode", event.target.value)
                        }
                        maxLength={10}
                      />
                    </div>
                    <Textarea
                      id="business-description"
                      label="Ceritakan usaha dan layananmu"
                      placeholder="Apa yang membuat layananmu istimewa?"
                      value={fields.description}
                      onChange={(event) => updateField("description", event.target.value)}
                      maxLength={2000}
                      rows={1}
                      className="min-h-12"
                    />
                    <Input
                      id="business-website"
                      label="Website atau media sosial"
                      type="url"
                      placeholder="https://"
                      value={fields.websiteUrl}
                      onChange={(event) => updateField("websiteUrl", event.target.value)}
                      feedback={
                        fields.websiteUrl.trim()
                          ? getFieldFeedback(
                              "websiteUrl",
                              isValidWebsite(fields.websiteUrl),
                              "Masukkan URL yang diawali http:// atau https://.",
                              "URL website valid.",
                            )
                          : undefined
                      }
                      maxLength={2048}
                    />
                    <p className="rounded-xl bg-surface px-4 py-3 text-xs leading-5 text-on-surface-muted">
                      Dokumen legalitas tidak diperlukan untuk mengajukan pendaftaran. Tim Narakarsa
                      akan menghubungimu jika ada verifikasi lanjutan.
                    </p>
                  </>
                ) : (
                  <>
                    <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-outline-strong/40 bg-surface/60 p-5 text-center sm:flex-row sm:text-left">
                      <Avatar
                        src={avatarPreview}
                        name={fields.name || "Foto profil"}
                        size="lg"
                      />
                      <div className="flex-1">
                        <p className="text-sm font-medium text-on-surface">Foto profil</p>
                        <p className="mt-1 text-xs leading-5 text-on-surface-muted">
                          Pilih gambar JPG, PNG, atau WebP hingga 5 MB.
                        </p>
                        <label
                          htmlFor="profile-photo"
                          className="mt-3 inline-flex h-9 cursor-pointer items-center gap-2 rounded-full border border-outline-strong/40 px-4 text-xs font-medium text-primary transition hover:bg-tonal"
                        >
                          <ImagePlus size={15} aria-hidden="true" />
                          {avatarPreview ? "Ganti foto" : "Pilih foto"}
                        </label>
                        <input
                          id="profile-photo"
                          type="file"
                          accept="image/png,image/jpeg,image/webp"
                          className="sr-only"
                          onChange={handlePhotoChange}
                        />
                        {avatarFileName && (
                          <p className="mt-2 text-xs text-on-surface-muted">{avatarFileName}</p>
                        )}
                      </div>
                    </div>
                    <p className="rounded-xl bg-warning-container/50 px-4 py-3 text-xs leading-5 text-on-surface">
                      Foto profil akan diunggah otomatis setelah email diverifikasi dan kamu masuk.
                    </p>
                    <Input
                      id="customer-username"
                      label="Username"
                      autoComplete="username"
                      leadingAddon={<span aria-hidden="true">@</span>}
                      placeholder="contoh: ruangcerita"
                      value={fields.username}
                      onChange={(event) =>
                        updateField("username", event.target.value.replace(/^@+/, ""))
                      }
                      feedback={getFieldFeedback(
                        "username",
                        isValidUsername(fields.username, fields.name),
                        "Username minimal 3 karakter, tidak boleh sama dengan nama, dan hanya boleh memakai huruf, angka, titik, atau garis bawah.",
                        "Format username valid.",
                      )}
                      required
                      minLength={3}
                      maxLength={30}
                    />
                    <p className="-mt-2 px-1 text-xs text-on-surface-muted">
                      Username tidak boleh sama dengan nama lengkap dan hanya dapat memakai huruf,
                      angka, titik, atau garis bawah.
                    </p>
                    <Textarea
                      id="customer-bio"
                      label="Bio"
                      placeholder="Ceritakan sedikit tentang dirimu"
                      value={fields.bio}
                      onChange={(event) => updateField("bio", event.target.value)}
                      maxLength={160}
                      rows={1}
                      className="min-h-12"
                    />
                    <p className="-mt-2 text-right text-xs text-on-surface-muted">
                      {fields.bio.length}/160
                    </p>
                  </>
                )}
              </section>
            )}

            {step === 3 && (
              <section aria-labelledby="registration-step-title" className="space-y-4">
                <h2 id="registration-step-title" className="text-base font-semibold text-on-surface">
                  Buat akses akun
                </h2>
                <Input
                  id="account-email"
                  label="Email"
                  type="email"
                  autoComplete="email"
                  placeholder="nama@email.com"
                  value={fields.email}
                  onChange={(event) => updateField("email", event.target.value)}
                  feedback={getFieldFeedback(
                    "email",
                    validateEmail(fields.email),
                    "Masukkan alamat email yang valid.",
                    "Email valid.",
                  )}
                  required
                  maxLength={254}
                />
                <PasswordInput
                  id="account-password"
                  label="Password"
                  autoComplete="new-password"
                  placeholder="Minimal 8 karakter"
                  value={fields.password}
                  onChange={(event) => updateField("password", event.target.value)}
                  feedback={getFieldFeedback(
                    "password",
                    !firstPasswordError,
                    firstPasswordError ?? "Password sudah memenuhi semua persyaratan.",
                    "Password sudah memenuhi semua persyaratan.",
                  )}
                  required
                  minLength={8}
                />
                <PasswordInput
                  id="confirm-password"
                  label="Konfirmasi password"
                  autoComplete="new-password"
                  placeholder="Ulangi password"
                  value={fields.confirmPassword}
                  onChange={(event) => updateField("confirmPassword", event.target.value)}
                  feedback={getFieldFeedback(
                    "confirmPassword",
                    !!fields.confirmPassword && fields.password === fields.confirmPassword,
                    "Konfirmasi password wajib diisi dan harus sama.",
                    "Konfirmasi password sudah sama.",
                  )}
                  required
                  minLength={8}
                />
              </section>
            )}

            <div className="flex items-center justify-between gap-3 border-t border-outline pt-4">
              {step > 1 ? (
                <Button
                  type="button"
                  variant="text"
                  disabled={pending}
                  onClick={() => {
                    setShowValidation(false);
                    setStep((current) => current - 1);
                  }}
                >
                  <ArrowLeft size={17} />
                  Kembali
                </Button>
              ) : (
                <span />
              )}
              <Button type="submit" disabled={pending} size="lg">
                {pending ? (
                  <>
                    <Spinner className="border-white border-t-transparent" />
                    Memproses...
                  </>
                ) : step < 3 ? (
                  <>
                    Lanjut <ArrowRight size={17} />
                  </>
                ) : (
                  <>
                    {isVendor ? "Kirim pengajuan" : "Buat akun"}
                    <ArrowRight size={17} />
                  </>
                )}
              </Button>
            </div>
          </form>
          {isAddressMapOpen && (
            <AddressMapPicker
              initialLocation={
                fields.latitude !== null && fields.longitude !== null
                  ? { latitude: fields.latitude, longitude: fields.longitude }
                  : null
              }
              onClose={() => setIsAddressMapOpen(false)}
              onSelect={selectDomicileAddress}
            />
          )}
        </>
      )}
    </AuthPageTemplate>
  );
}
