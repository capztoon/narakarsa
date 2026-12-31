"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Pencil, UserRound } from "lucide-react";
import { Avatar, Button, Card, Spinner } from "@/components/1_atoms";
import { EmptyState } from "@/components/2_molecules";
import { AccountSwitcherDrawer } from "@/components/3_organisms/AccountSwitcherDrawer";
import { ProfileBusinessHub } from "@/components/3_organisms/ProfileBusinessHub";
import { useSession } from "@/components/4_templates/SessionContext";
import type { ProfileData, ProfileService } from "@/lib/profile-data";

type CustomerTab = "info" | "posts" | "about";

interface CustomerInfo {
  phoneNumber: string;
  city: string | null;
  email?: string;
  fullAddress?: string | null;
  gender?: string | null;
  birthDate?: string | null;
}

interface ProfilePost {
  id: string;
  title: string | null;
  content: string;
  createdAt: string | null;
  images: { url: string; type: string | null }[];
}

interface ProfileResponse {
  name: string;
  username: string;
  role: "CUSTOMER" | "VENDOR";
  bio: string | null;
  avatarUrl: string | null;
  isOwner: boolean;
  canViewInfo: boolean;
  info: CustomerInfo | null;
  vendor: {
    businessName: string;
    category: string;
    city: string | null;
    businessEmail: string | null;
    businessPhone: string | null;
    description: string | null;
    isVerified: boolean;
    isOpen: boolean;
    rating: string | null;
    applicationStatus: string | null;
    websiteUrl: string | null;
    services: ProfileService[];
    businessHours: { days: string; hours: string }[];
    stats: {
      posts: number;
      customers: number;
      followers: number;
      following: number;
      services: number;
    };
  } | null;
  posts: ProfilePost[];
}

function isCustomerInfo(value: unknown): value is CustomerInfo {
  if (!value || typeof value !== "object") return false;
  const info = value as Record<string, unknown>;
  return (
    typeof info.phoneNumber === "string" &&
    (typeof info.city === "string" || info.city === null) &&
    (info.email === undefined || typeof info.email === "string") &&
    (info.fullAddress === undefined ||
      typeof info.fullAddress === "string" ||
      info.fullAddress === null) &&
    (info.gender === undefined || typeof info.gender === "string" || info.gender === null) &&
    (info.birthDate === undefined ||
      typeof info.birthDate === "string" ||
      info.birthDate === null)
  );
}

function isProfilePost(value: unknown): value is ProfilePost {
  if (!value || typeof value !== "object") return false;
  const post = value as Record<string, unknown>;
  if (
    typeof post.id !== "string" ||
    (typeof post.title !== "string" && post.title !== null) ||
    typeof post.content !== "string" ||
    (typeof post.createdAt !== "string" && post.createdAt !== null) ||
    !Array.isArray(post.images)
  ) {
    return false;
  }
  return post.images.every(
    (image) =>
      image !== null &&
      typeof image === "object" &&
      "url" in image &&
      typeof image.url === "string" &&
      "type" in image &&
      (typeof image.type === "string" || image.type === null),
  );
}

function isProfileService(value: unknown): value is ProfileService {
  if (!value || typeof value !== "object") return false;
  const service = value as Record<string, unknown>;
  return (
    typeof service.id === "string" &&
    typeof service.name === "string" &&
    typeof service.detail === "string" &&
    typeof service.category === "string" &&
    typeof service.price === "string"
  );
}

function isVendorStats(
  value: unknown,
): value is NonNullable<ProfileResponse["vendor"]>["stats"] {
  if (!value || typeof value !== "object") return false;
  const stats = value as Record<string, unknown>;
  return ["posts", "customers", "followers", "following", "services"].every(
    (key) => typeof stats[key] === "number",
  );
}

function isVendorProfile(
  value: unknown,
): value is NonNullable<ProfileResponse["vendor"]> {
  if (!value || typeof value !== "object") return false;
  const vendor = value as Record<string, unknown>;
  return (
    typeof vendor.businessName === "string" &&
    typeof vendor.category === "string" &&
    (typeof vendor.city === "string" || vendor.city === null) &&
    (typeof vendor.businessEmail === "string" || vendor.businessEmail === null) &&
    (typeof vendor.businessPhone === "string" || vendor.businessPhone === null) &&
    (typeof vendor.description === "string" || vendor.description === null) &&
    typeof vendor.isVerified === "boolean" &&
    typeof vendor.isOpen === "boolean" &&
    (typeof vendor.rating === "string" || vendor.rating === null) &&
    (typeof vendor.applicationStatus === "string" || vendor.applicationStatus === null) &&
    (typeof vendor.websiteUrl === "string" || vendor.websiteUrl === null) &&
    Array.isArray(vendor.services) &&
    vendor.services.every(isProfileService) &&
    Array.isArray(vendor.businessHours) &&
    vendor.businessHours.every(
      (item) =>
        item !== null &&
        typeof item === "object" &&
        "days" in item &&
        typeof item.days === "string" &&
        "hours" in item &&
        typeof item.hours === "string",
    ) &&
    isVendorStats(vendor.stats)
  );
}

function isProfileResponse(value: unknown): value is { profile: ProfileResponse } {
  if (!value || typeof value !== "object" || !("profile" in value)) return false;
  const profile = value.profile;
  if (!profile || typeof profile !== "object") return false;
  const candidate = profile as Record<string, unknown>;
  return (
    typeof candidate.name === "string" &&
    typeof candidate.username === "string" &&
    (candidate.role === "CUSTOMER" || candidate.role === "VENDOR") &&
    (typeof candidate.bio === "string" || candidate.bio === null) &&
    (typeof candidate.avatarUrl === "string" || candidate.avatarUrl === null) &&
    typeof candidate.isOwner === "boolean" &&
    typeof candidate.canViewInfo === "boolean" &&
    (candidate.canViewInfo
      ? isCustomerInfo(candidate.info)
      : candidate.info === null) &&
    (candidate.role === "VENDOR"
      ? isVendorProfile(candidate.vendor)
      : candidate.vendor === null) &&
    Array.isArray(candidate.posts) &&
    candidate.posts.every(isProfilePost)
  );
}

function profileErrorMessage(value: unknown, fallback: string) {
  if (!value || typeof value !== "object" || !("error" in value)) return fallback;
  return typeof value.error === "string" ? value.error : fallback;
}

function normalizeProfileUsername(username: string) {
  let decodedUsername = username;
  try {
    decodedUsername = decodeURIComponent(username);
  } catch {
    // Keep malformed path input so the profile endpoint can return a normal not-found response.
  }
  return decodedUsername.replace(/^@/, "").trim();
}

function Detail({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid gap-1 border-b border-outline py-3 last:border-0 sm:grid-cols-[10rem_1fr]">
      <dt className="text-xs font-medium text-on-surface-muted">{label}</dt>
      <dd className="break-words text-sm text-on-surface">{children || "Belum diisi"}</dd>
    </div>
  );
}

export function ProfilePage({ username }: { username: string }) {
  const router = useRouter();
  const { user } = useSession();
  const profileUsername = normalizeProfileUsername(username);
  const [loadState, setLoadState] = useState<{
    username: string;
    isLoading: boolean;
    profile: ProfileResponse | null;
    error: string;
  }>(() => ({ username, isLoading: true, profile: null, error: "" }));
  const [activeTab, setActiveTab] = useState<CustomerTab>("posts");
  const [isAccountDrawerOpen, setIsAccountDrawerOpen] = useState(false);

  useEffect(() => {
    let active = true;

    fetch(`/api/public-profiles/${encodeURIComponent(profileUsername)}`, {
      cache: "no-store",
    })
      .then(async (response) => {
        const body: unknown = await response.json().catch(() => undefined);
        if (!response.ok) {
          throw new Error(profileErrorMessage(body, "Profil belum dapat dimuat."));
        }
        if (!isProfileResponse(body)) {
          throw new Error("Data profil yang diterima tidak sesuai.");
        }
        return body.profile;
      })
      .then((loadedProfile) => {
        if (active) {
          setLoadState({
            username: profileUsername,
            isLoading: false,
            profile: loadedProfile,
            error: "",
          });
        }
      })
      .catch((error: unknown) => {
        if (!active) return;
        setLoadState({
          username: profileUsername,
          isLoading: false,
          profile: null,
          error: error instanceof Error ? error.message : "Profil belum dapat dimuat.",
        });
      })

    return () => {
      active = false;
    };
  }, [profileUsername]);

  const isLoading = loadState.username !== profileUsername || loadState.isLoading;
  const profile = loadState.username === profileUsername ? loadState.profile : null;
  const loadError = loadState.username === profileUsername ? loadState.error : "";

  const businessProfile = useMemo(() => {
    if (!profile || profile.role !== "VENDOR" || !profile.vendor) return null;
    return {
      username: profile.username,
      name: profile.name,
      businessName: profile.vendor.businessName,
      category: profile.vendor.category,
      location: profile.vendor.city ?? "",
      email: profile.vendor.businessEmail ?? "",
      phone: profile.vendor.businessPhone ?? "",
      bio: profile.vendor.description ?? profile.bio ?? "",
      isVerified: profile.vendor.isVerified,
      isOpen: profile.vendor.isOpen,
      businessHours: profile.vendor.businessHours,
      services: profile.vendor.services,
      socialMedia: profile.vendor.websiteUrl
        ? [{ name: "Website", url: profile.vendor.websiteUrl }]
        : [],
      stats: {
        posts: profile.vendor.stats.posts.toLocaleString("id-ID"),
        customers: profile.vendor.stats.customers.toLocaleString("id-ID"),
        rating: profile.vendor.rating ?? "—",
        followers: profile.vendor.stats.followers.toLocaleString("id-ID"),
        following: profile.vendor.stats.following.toLocaleString("id-ID"),
      },
    } satisfies ProfileData;
  }, [profile]);

  if (isLoading) {
    return (
      <div className="flex min-h-48 items-center justify-center gap-2 text-sm text-on-surface-muted" role="status">
        <Spinner />
        Memuat profil...
      </div>
    );
  }

  if (loadError || !profile) {
    return (
      <EmptyState
        title="Profil belum dapat dimuat"
        description={loadError || "Coba muat ulang halaman."}
      />
    );
  }

  if (businessProfile) {
    return (
      <>
        <div className="min-w-0">
          <ProfileBusinessHub
            key={profile.username}
            profile={businessProfile}
            onBack={() => router.back()}
            onEditProfile={
              profile.isOwner && user ? () => router.push("/you/edit") : undefined
            }
            onManageAccount={
              profile.isOwner && user ? () => setIsAccountDrawerOpen(true) : undefined
            }
          />
        </div>
        {isAccountDrawerOpen && profile.isOwner && user && (
          <AccountSwitcherDrawer
            open={isAccountDrawerOpen}
            onClose={() => setIsAccountDrawerOpen(false)}
            user={user}
          />
        )}
      </>
    );
  }

  const tabs: { id: CustomerTab; label: string }[] = [
    ...(profile.canViewInfo ? [{ id: "info" as const, label: "Info" }] : []),
    { id: "posts", label: "Postingan" },
    { id: "about", label: "Tentang" },
  ];
  const currentTab =
    activeTab === "info" && !profile.canViewInfo ? "posts" : activeTab;

  return (
    <div className="min-w-0 space-y-4 sm:space-y-5">
      <Card variant="outlined" className="flex min-w-0 items-center gap-4 p-4 sm:p-6">
        <Avatar src={profile.avatarUrl} name={profile.name} size="lg" className="h-20 w-20" />
        <div className="min-w-0 flex-1">
          <h1 className="break-words text-xl font-semibold text-on-surface">{profile.name}</h1>
          <p className="mt-1 break-all text-sm text-on-surface-muted">@{profile.username}</p>
          <p className="mt-2 inline-flex items-center gap-1 text-xs text-on-surface-muted">
            <UserRound className="size-3.5" aria-hidden="true" />
            Customer
          </p>
        </div>
        {profile.isOwner && user && (
          <div className="flex shrink-0 flex-col gap-2 sm:flex-row">
            <Link
              href="/you/edit"
              className="inline-flex h-8 items-center justify-center gap-2 rounded-full bg-primary px-4 text-xs font-medium text-white transition hover:bg-primary-hover"
            >
              <Pencil className="size-3.5" aria-hidden="true" />
              Edit profil
            </Link>
            <Button
              type="button"
              variant="outlined"
              size="sm"
              onClick={() => setIsAccountDrawerOpen(true)}
              aria-label="Kelola akun"
            >
              Akun
            </Button>
          </div>
        )}
      </Card>

      <nav
        role="tablist"
        aria-label="Bagian profil customer"
        className="flex min-w-0 gap-6 overflow-x-auto px-2"
      >
        {tabs.map((tab) => (
          <button
            key={tab.id}
            id={`customer-profile-tab-${tab.id}`}
            type="button"
            role="tab"
            aria-selected={currentTab === tab.id}
            aria-controls={`customer-profile-panel-${tab.id}`}
            onClick={() => setActiveTab(tab.id)}
            className={`shrink-0 border-b-2 px-1 py-3 text-sm font-medium transition ${
              currentTab === tab.id
                ? "border-primary text-primary"
                : "border-transparent text-on-surface-muted hover:text-on-surface"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </nav>

      <section
        id={`customer-profile-panel-${currentTab}`}
        role="tabpanel"
        aria-labelledby={`customer-profile-tab-${currentTab}`}
        className="min-w-0"
      >
        {currentTab === "info" && profile.canViewInfo && profile.info && (
          <Card variant="outlined" className="p-4 sm:p-6">
            <h2 className="mb-2 text-base font-semibold text-on-surface">Info customer</h2>
            <dl>
              <Detail label="Nama">{profile.name}</Detail>
              <Detail label="Username">@{profile.username}</Detail>
              <Detail label="Kota">{profile.info.city}</Detail>
              <Detail label="Nomor HP">{profile.info.phoneNumber}</Detail>
              {profile.isOwner && (
                <>
                  <Detail label="Email">{profile.info.email}</Detail>
                  <Detail label="Alamat lengkap">{profile.info.fullAddress}</Detail>
                  <Detail label="Tanggal lahir">{profile.info.birthDate}</Detail>
                  <Detail label="Gender">{profile.info.gender}</Detail>
                </>
              )}
            </dl>
          </Card>
        )}
        {currentTab === "posts" &&
          (profile.posts.length ? (
            <div className="space-y-3">
              {profile.posts.map((post) => (
                <Card key={post.id} variant="outlined" className="p-4 sm:p-5">
                  {post.title && (
                    <h2 className="text-base font-semibold text-on-surface">{post.title}</h2>
                  )}
                  <p className="whitespace-pre-wrap break-words text-sm leading-6 text-on-surface">
                    {post.content}
                  </p>
                  {post.createdAt && (
                    <time
                      dateTime={post.createdAt}
                      className="mt-3 block text-xs text-on-surface-muted"
                    >
                      {new Date(post.createdAt).toLocaleDateString("id-ID")}
                    </time>
                  )}
                  {post.images.map((image, index) => (
                    <Image
                      key={`${post.id}-${index}`}
                      width={800}
                      height={600}
                      unoptimized
                      src={image.url}
                      alt={`Gambar postingan ${index + 1}`}
                      className="mt-3 max-h-96 w-full rounded-2xl object-cover"
                    />
                  ))}
                </Card>
              ))}
            </div>
          ) : (
            <EmptyState
              title="Belum ada postingan"
              description="Postingan yang dibagikan customer akan tampil di sini."
            />
          ))}
        {currentTab === "about" && (
          <Card variant="outlined" className="p-4 sm:p-6">
            <h2 className="mb-2 text-base font-semibold text-on-surface">Tentang</h2>
            <p className="whitespace-pre-wrap break-words text-sm leading-6 text-on-surface">
              {profile.bio || "Belum ada informasi tentang customer ini."}
            </p>
          </Card>
        )}
      </section>

      {isAccountDrawerOpen && profile.isOwner && user && (
        <AccountSwitcherDrawer
          open={isAccountDrawerOpen}
          onClose={() => setIsAccountDrawerOpen(false)}
          user={user}
        />
      )}
    </div>
  );
}
