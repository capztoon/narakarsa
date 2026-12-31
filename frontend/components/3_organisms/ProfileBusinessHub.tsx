"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  CalendarDays,
  Check,
  Clock3,
  Filter,
  Globe,
  Mail,
  MapPin,
  Pencil,
  Phone,
  Repeat2,
  Share2,
  Star,
} from "lucide-react";
import { Badge, Button, Card, Select, Spinner, Switch } from "@/components/1_atoms";
import {
  BottomDrawer,
  EmptyState,
  FeedPostCard,
  ProfileServiceCard,
  ProfileStat,
} from "@/components/2_molecules";
import type { BusinessProfilePost, ProfileData } from "@/lib/profile-data";
import { cn } from "@/lib/utils";
import { useSnackbar } from "@/components/4_templates/SnackbarContext";
import { getPosts } from "@/services/post.service";
import { ProfileIdentityCard } from "./ProfileIdentityCard";

type BusinessTab = "catalog" | "posts" | "info" | "about";
type PostSourceFilter = BusinessProfilePost["source"];
type ExploreFilter = "Semua" | "Populer" | "Terdekat";
type FeedSort = "newest" | "oldest";
type BusinessAvailability = "open" | "closed";
interface ProfileImageResponse {
  username: string | null;
  avatarUrl: string | null;
  coverUrl: string | null;
}

function isProfileImageResponse(value: unknown): value is ProfileImageResponse {
  if (!value || typeof value !== "object") return false;
  const response = value as Record<string, unknown>;
  return (
    (typeof response.username === "string" || response.username === null) &&
    (typeof response.avatarUrl === "string" || response.avatarUrl === null) &&
    (typeof response.coverUrl === "string" || response.coverUrl === null)
  );
}

const BUSINESS_AVAILABILITY_OPTIONS: {
  value: BusinessAvailability;
  label: string;
}[] = [
  { value: "open", label: "Buka" },
  { value: "closed", label: "Tutup" },
];

const BUSINESS_TABS: { id: BusinessTab; label: string }[] = [
  { id: "catalog", label: "Katalog" },
  { id: "info", label: "Info" },
  { id: "posts", label: "Postingan" },
  { id: "about", label: "Tentang" },
];

const POST_SOURCE_OPTIONS: { value: PostSourceFilter; label: string }[] = [
  { value: "business", label: "Postinganmu" },
  { value: "review", label: "Ulasan" },
];

const EXPLORE_FILTERS: ExploreFilter[] = ["Semua", "Populer", "Terdekat"];

export function ProfileBusinessHub({
  profile,
  onBack,
  onManageAccount,
}: {
  profile: ProfileData;
  onBack: () => void;
  onManageAccount?: () => void;
}) {
  const [activeTab, setActiveTab] = useState<BusinessTab>("catalog");
  const [isEditing, setIsEditing] = useState(false);
  const [bio, setBio] = useState(profile.bio);
  const [availability, setAvailability] = useState<BusinessAvailability>(
    profile.isOpen ? "open" : "closed",
  );
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [coverPreview, setCoverPreview] = useState<string | null>(null);
  const [isProfileOwner, setIsProfileOwner] = useState(false);
  const [postSourceFilter, setPostSourceFilter] = useState<PostSourceFilter>("business");
  const [exploreFilter, setExploreFilter] = useState<ExploreFilter>("Semua");
  const [sortOrder, setSortOrder] = useState<FeedSort>("newest");
  const [isCompactView, setIsCompactView] = useState(false);
  const [isFilterDrawerOpen, setIsFilterDrawerOpen] = useState(false);
  const [postState, setPostState] = useState<{
    username: string;
    isLoading: boolean;
    posts: Awaited<ReturnType<typeof getPosts>>;
    error: string;
  }>({ username: "", isLoading: true, posts: [], error: "" });
  const { showSnackbar } = useSnackbar();

  useEffect(() => {
    let active = true;

    fetch("/api/storage/profile", { cache: "no-store" })
      .then(async (response) => {
        if (response.status === 401) return null;

        let body: unknown;
        try {
          body = await response.json();
        } catch {
          throw new Error("Respons foto profil tidak dapat dibaca.");
        }

        if (!response.ok) {
          const errorMessage =
            body &&
            typeof body === "object" &&
            "error" in body &&
            typeof body.error === "string"
              ? body.error
              : "Foto profil belum dapat dimuat.";
          throw new Error(errorMessage);
        }

        if (!isProfileImageResponse(body)) {
          throw new Error("Data foto profil yang diterima tidak sesuai.");
        }

        return body;
      })
      .then((assets) => {
        if (!active || !assets || assets.username !== profile.username) return;
        setIsProfileOwner(true);
        setAvatarPreview(assets.avatarUrl);
        setCoverPreview(assets.coverUrl);
      })
      .catch((error: unknown) => {
        if (active) {
          showSnackbar(
            error instanceof Error ? error.message : "Foto profil belum dapat dimuat.",
            { variant: "error", appearance: "solid" },
          );
        }
      });

    return () => {
      active = false;
    };
  }, [profile.username, showSnackbar]);

  useEffect(() => {
    let active = true;
    getPosts({ author: profile.username })
      .then((posts) => {
        if (active) {
          setPostState({ username: profile.username, isLoading: false, posts, error: "" });
        }
      })
      .catch((error: unknown) => {
        if (active) {
          setPostState({
            username: profile.username,
            isLoading: false,
            posts: [],
            error: error instanceof Error ? error.message : "Postingan belum dapat dimuat.",
          });
        }
      });
    return () => {
      active = false;
    };
  }, [profile.username]);

  const isLoadingPosts = postState.username !== profile.username || postState.isLoading;
  const postLoadError = postState.username === profile.username ? postState.error : "";
  const profilePosts = useMemo(
    () =>
      (postState.username === profile.username ? postState.posts : []).map((post) => ({
        ...post,
        source: post.postType === "REVIEW" ? "review" as const : "business" as const,
        ...(post.rating === null ? {} : { rating: post.rating }),
      })),
    [postState.posts, postState.username, profile.username],
  );
  const visiblePosts = useMemo(() => {
    let result = profilePosts.filter((post) => post.source === postSourceFilter);

    if (exploreFilter === "Terdekat") result = result.filter((post) => post.isNearby);
    if (exploreFilter === "Populer") {
      return [...result].sort((first, second) => second.likes - first.likes);
    }

    return sortOrder === "newest" ? result : [...result].reverse();
  }, [exploreFilter, postSourceFilter, profilePosts, sortOrder]);

  const sortLabel = sortOrder === "newest" ? "Terbaru" : "Terlama";
  const activeFilterLabel =
    POST_SOURCE_OPTIONS.find(({ value }) => value === postSourceFilter)?.label ?? "Postinganmu";
  const availabilityDotClass =
    availability === "closed"
      ? "bg-slate-400"
      : "bg-emerald-500";
  const availabilityWidthClass = availability === "closed" ? "w-28" : "w-32";

  async function updateAvailability(value: BusinessAvailability) {
    try {
      const response = await fetch(
        `/api/public-profiles/${encodeURIComponent(profile.username)}/availability`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ isOpen: value === "open" }),
          cache: "no-store",
        },
      );
      const body: unknown = await response.json().catch(() => undefined);
      if (!response.ok) {
        const message =
          body && typeof body === "object" && "error" in body && typeof body.error === "string"
            ? body.error
            : "Status bisnis belum dapat diperbarui.";
        throw new Error(message);
      }
      if (!body || typeof body !== "object" || !("isOpen" in body) || typeof body.isOpen !== "boolean") {
        throw new Error("Respons status bisnis tidak sesuai.");
      }
      setAvailability(body.isOpen ? "open" : "closed");
    } catch (error) {
      showSnackbar(
        error instanceof Error ? error.message : "Status bisnis belum dapat diperbarui.",
        { variant: "error", appearance: "solid" },
      );
    }
  }

  async function saveProfileDescription() {
    try {
      const response = await fetch(
        `/api/public-profiles/${encodeURIComponent(profile.username)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ bio }),
          cache: "no-store",
        },
      );
      const body: unknown = await response.json().catch(() => undefined);
      if (!response.ok) {
        const message =
          body && typeof body === "object" && "error" in body && typeof body.error === "string"
            ? body.error
            : "Deskripsi bisnis belum dapat disimpan.";
        throw new Error(message);
      }
      if (!body || typeof body !== "object" || !("bio" in body) || typeof body.bio !== "string") {
        throw new Error("Respons deskripsi bisnis tidak sesuai.");
      }
      setBio(body.bio);
      setIsEditing(false);
      showSnackbar("Deskripsi bisnis berhasil disimpan.", {
        variant: "success",
        appearance: "solid",
      });
    } catch (error) {
      showSnackbar(
        error instanceof Error ? error.message : "Deskripsi bisnis belum dapat disimpan.",
        { variant: "error", appearance: "solid" },
      );
    }
  }

  async function handleImageChange(
    file: File,
    image: "avatar" | "cover",
    setPreview: (preview: string | null) => void,
    imageLabel: string,
  ) {
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      showSnackbar("Pilih file gambar yang valid.", {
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

    try {
      const response = await fetch(`/api/storage/profile/${image}`, {
        method: "PUT",
        headers: { "Content-Type": file.type },
        body: file,
        cache: "no-store",
      });

      let body: unknown;
      try {
        body = await response.json();
      } catch {
        throw new Error("Respons server penyimpanan tidak dapat dibaca.");
      }

      if (!response.ok) {
        const errorMessage =
          body &&
          typeof body === "object" &&
          "error" in body &&
          typeof body.error === "string"
            ? body.error
            : `${imageLabel} belum dapat disimpan.`;
        throw new Error(errorMessage);
      }

      if (
        !body ||
        typeof body !== "object" ||
        !("url" in body) ||
        typeof body.url !== "string"
      ) {
        throw new Error("Server tidak mengirim alamat foto yang valid.");
      }

      setPreview(body.url);
      showSnackbar(`${imageLabel} berhasil disimpan.`, {
        variant: "success",
        appearance: "solid",
      });
    } catch (error) {
      showSnackbar(
        error instanceof Error
          ? error.message
          : `${imageLabel} belum dapat disimpan. Coba lagi.`,
        { variant: "error", appearance: "solid" },
      );
    }
  }

  async function shareBusinessProfile() {
    const url = `${window.location.origin}/@${profile.username}`;

    if (navigator.share) {
      try {
        await navigator.share({
          title: profile.businessName,
          text: `Lihat profil @${profile.username}`,
          url,
        });
        return;
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") return;
      }
    }

    if (!navigator.clipboard?.writeText) {
      showSnackbar(`Tidak bisa membagikan otomatis. Salin tautan ini: ${url}`, {
        variant: "error",
        appearance: "solid",
      });
      return;
    }

    try {
      await navigator.clipboard.writeText(url);
      showSnackbar(`Tautan profil @${profile.username} disalin.`, {
        variant: "success",
        appearance: "solid",
      });
    } catch (error) {
      showSnackbar(
        error instanceof Error
          ? `Tautan profil tidak dapat disalin: ${error.message}`
          : "Tautan profil tidak dapat disalin.",
        { variant: "error", appearance: "solid" },
      );
    }
  }

  const availabilityControl = (
    <div
      className={cn(
        "relative overflow-hidden rounded-full border border-outline bg-white p-1 shadow-md",
        availabilityWidthClass,
      )}
    >
      <span
        aria-hidden="true"
        className={cn("absolute left-3 top-1/2 z-10 size-2 -translate-y-1/2 rounded-full", availabilityDotClass)}
      />
      <Select
        aria-label="Status ketersediaan bisnis"
        options={BUSINESS_AVAILABILITY_OPTIONS}
        value={availability}
        onValueChange={(value) => {
          if (value === "open" || value === "closed") {
            void updateAvailability(value);
          }
        }}
        className="h-8 justify-center rounded-full border-0 bg-transparent pl-6 pr-2 text-xs whitespace-nowrap hover:bg-surface"
      />
    </div>
  );

  return (
    <section className="min-w-0 space-y-4 sm:space-y-5" aria-label="Profil bisnis">
      <Button type="button" variant="text" size="sm" onClick={onBack} className="px-1">
        <ArrowLeft className="size-4" aria-hidden="true" />
        Kembali ke profil
      </Button>

      <ProfileIdentityCard
        profile={profile}
        isVerified={profile.isVerified}
        displayName={profile.businessName}
        avatarSrc={avatarPreview}
        onAvatarChange={
          isProfileOwner
            ? (file) => void handleImageChange(file, "avatar", setAvatarPreview, "Foto profil")
            : undefined
        }
        coverSrc={coverPreview}
        onCoverChange={
          isProfileOwner
            ? (file) => void handleImageChange(file, "cover", setCoverPreview, "Foto sampul")
            : undefined
        }
        statusControl={isProfileOwner ? availabilityControl : (
          <Badge variant="blue" className="rounded-full">
            {profile.isOpen ? "Buka" : "Tutup"}
          </Badge>
        )}
        secondaryAction={
          <div className="flex w-full gap-2 sm:w-auto">
            <Button
              type="button"
              variant="filled"
              size="sm"
              onClick={shareBusinessProfile}
              className="flex-1 sm:flex-none"
            >
              <Share2 className="size-4" aria-hidden="true" />
              Bagikan profil
            </Button>
            {onManageAccount && (
              <Button
                type="button"
                variant="outlined"
                size="sm"
                onClick={onManageAccount}
                aria-label="Kelola akun"
              >
                <Repeat2 className="size-4" aria-hidden="true" />
                Akun
              </Button>
            )}
          </div>
        }
        actionLabel={isEditing ? "Selesai" : "Edit profil"}
        actionIcon={
          isEditing ? (
            <Check className="size-4" aria-hidden="true" />
          ) : (
            <Pencil className="size-4" aria-hidden="true" />
          )
        }
        onAction={
          isProfileOwner
            ? () => {
                if (isEditing) {
                  void saveProfileDescription();
                } else {
                  setIsEditing(true);
                  setActiveTab("about");
                }
              }
            : undefined
        }
      />

      <nav
        role="tablist"
        aria-label="Bagian profil bisnis"
        className="flex min-w-0 gap-5 overflow-x-auto border-y border-outline px-2 sm:gap-8"
      >
        {BUSINESS_TABS.map(({ id, label }) => (
          <button
            key={id}
            id={`business-tab-${id}`}
            type="button"
            role="tab"
            aria-selected={activeTab === id}
            aria-controls={activeTab === id ? `business-panel-${id}` : undefined}
            onClick={() => setActiveTab(id)}
            className={cn(
              "shrink-0 whitespace-nowrap border-b-2 border-transparent px-1 py-3 text-sm font-medium text-on-surface-muted transition hover:text-on-surface",
              activeTab === id && "border-primary text-primary",
            )}
          >
            {label}
          </button>
        ))}
      </nav>

      <div
        id={`business-panel-${activeTab}`}
        role="tabpanel"
        aria-labelledby={`business-tab-${activeTab}`}
        className="min-w-0"
      >
        {activeTab === "catalog" && (
          <div className="grid min-w-0 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {profile.services.map((service) => (
              <ProfileServiceCard key={service.id} service={service} />
            ))}
            {profile.services.length === 0 && (
              <EmptyState
                title="Katalog belum tersedia"
                description="Vendor ini belum menambahkan layanan ke katalog."
              />
            )}
          </div>
        )}

        {activeTab === "posts" && (
          <div className="min-w-0 space-y-4">
            <div className="flex min-w-0 items-center justify-between gap-3 rounded-2xl border border-outline bg-white px-4 py-3">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-on-surface">Total Rating</p>
                <p className="mt-1 text-xs text-on-surface-muted">Rating dari ulasan pelanggan</p>
              </div>
              <div
                className="flex shrink-0 items-center gap-1.5"
                aria-label={`Total rating ${profile.stats.rating} dari 5`}
              >
                <Star className="size-5 fill-current text-amber-500" aria-hidden="true" />
                <span className="text-lg font-semibold text-on-surface">
                  {profile.stats.rating}
                </span>
                <span className="text-xs text-on-surface-muted">/ 5</span>
              </div>
            </div>

            <div className="flex min-w-0 flex-wrap items-center justify-between gap-3">
              <Switch
                checked={isCompactView}
                onChange={setIsCompactView}
                label="Pilih tampilan postingan"
              />
              <Button
                type="button"
                variant="outlined"
                size="sm"
                onClick={() => setIsFilterDrawerOpen(true)}
                className="h-9 whitespace-nowrap px-3"
                aria-label={`Filter ${activeFilterLabel}, urutan ${sortLabel}`}
                title={`Filter ${activeFilterLabel}, urutan ${sortLabel}`}
              >
                {activeFilterLabel}
                {sortOrder === "newest" ? (
                  <ArrowUp className="size-4" aria-hidden="true" />
                ) : (
                  <ArrowDown className="size-4" aria-hidden="true" />
                )}
              </Button>
            </div>

            {isLoadingPosts ? (
              <div className="flex items-center justify-center gap-2 py-8 text-sm text-on-surface-muted" role="status">
                <Spinner />
                Memuat postingan...
              </div>
            ) : postLoadError ? (
              <EmptyState title="Postingan belum dapat dimuat" description={postLoadError} />
            ) : visiblePosts.length > 0 ? (
              <div className="min-w-0 space-y-4" aria-live="polite">
                {visiblePosts.map((post) => (
                  <div key={post.id} className="min-w-0">
                    {post.rating !== null && (
                      <div className="mb-2 flex min-w-0 flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-on-surface">
                          <Star
                            className="size-3.5 fill-current text-amber-500"
                            aria-hidden="true"
                          />
                          {post.rating.toFixed(1)}
                        </span>
                      </div>
                    )}
                    <FeedPostCard post={post} compact={isCompactView} />
                  </div>
                ))}
              </div>
            ) : (
              <EmptyState
                title="Belum ada postingan di filter ini"
                description="Coba pilih jenis postingan atau filter yang lain."
              />
            )}
          </div>
        )}

        {activeTab === "info" && (
          <div className="grid min-w-0 gap-3 md:grid-cols-2">
            <Card variant="outlined" className="min-w-0 space-y-4 p-4 sm:p-5">
              <div className="flex items-center gap-2">
                <Clock3 className="size-4 shrink-0 text-primary" aria-hidden="true" />
                <h2 className="text-sm font-semibold text-on-surface">Jam operasional</h2>
              </div>
              <dl className="divide-y divide-outline">
                {profile.businessHours.map(({ days, hours }) => (
                  <div
                    key={days}
                    className="flex min-w-0 flex-wrap items-center justify-between gap-x-4 gap-y-1 py-3 first:pt-0 last:pb-0"
                  >
                    <dt className="text-sm text-on-surface-muted">{days}</dt>
                    <dd className="text-sm font-medium text-on-surface">{hours}</dd>
                  </div>
                ))}
              </dl>
            </Card>

            <Card variant="outlined" className="min-w-0 space-y-3 p-4 sm:p-5">
              <div className="flex items-center gap-2">
                <MapPin className="size-4 shrink-0 text-primary" aria-hidden="true" />
                <h2 className="text-sm font-semibold text-on-surface">Lokasi</h2>
              </div>
              <p className="break-words text-sm leading-relaxed text-on-surface-muted">
                {profile.location}
              </p>
              <p className="text-xs leading-relaxed text-on-surface-muted">
                Area layanan vendor yang terdaftar.
              </p>
            </Card>

            <Card variant="outlined" className="min-w-0 space-y-3 p-4 sm:p-5">
              <h2 className="text-sm font-semibold text-on-surface">Kontak</h2>
              {profile.email ? (
                <a
                  href={`mailto:${profile.email}`}
                  className="flex min-w-0 items-start gap-2 text-sm text-on-surface-muted hover:text-primary"
                >
                  <Mail className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
                  <span className="break-all">{profile.email}</span>
                </a>
              ) : (
                <p className="text-sm text-on-surface-muted">Email bisnis belum tersedia.</p>
              )}
              {profile.phone ? (
                <a
                  href={`tel:${profile.phone.replace(/[^\d+]/g, "")}`}
                  className="flex min-w-0 items-start gap-2 text-sm text-on-surface-muted hover:text-primary"
                >
                  <Phone className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
                  <span className="break-words">{profile.phone}</span>
                </a>
              ) : (
                <p className="text-sm text-on-surface-muted">Telepon bisnis belum tersedia.</p>
              )}
            </Card>

            <Card variant="outlined" className="min-w-0 space-y-3 p-4 sm:p-5">
              <div className="flex items-center gap-2">
                <Globe className="size-4 shrink-0 text-primary" aria-hidden="true" />
                <h2 className="text-sm font-semibold text-on-surface">Media sosial</h2>
              </div>
              {profile.socialMedia.length > 0 ? (
                <ul className="space-y-2">
                  {profile.socialMedia.map(({ name, url }) => (
                    <li key={name} className="min-w-0 break-all text-sm text-on-surface-muted">
                      <span className="font-medium text-on-surface">{name}:</span> {url}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-on-surface-muted">
                  Belum ada tautan media sosial yang ditambahkan.
                </p>
              )}
            </Card>
          </div>
        )}

        {activeTab === "about" && (
          <div className="min-w-0 space-y-3">
            <div className="grid min-w-0 grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3">
              <ProfileStat value={profile.stats.posts} label="Postingan" />
              <ProfileStat value={profile.stats.followers} label="Pengikut" />
              <ProfileStat value={profile.stats.following} label="Mengikuti" />
              <ProfileStat value={profile.stats.rating} label="Penilaian" />
            </div>
            <div className="grid min-w-0 gap-3 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
              <Card variant="outlined" className="min-w-0 p-4 sm:p-5">
                <h2 className="mb-3 text-sm font-semibold text-on-surface">Tentang bisnis</h2>
                {isEditing ? (
                  <textarea
                    aria-label="Deskripsi bisnis"
                    value={bio}
                    onChange={(event) => setBio(event.target.value)}
                    className="min-h-28 w-full min-w-0 resize-y rounded-xl border border-outline bg-white p-3 text-sm leading-relaxed text-on-surface focus:border-primary focus:outline-none"
                  />
                ) : (
                  <p className="break-words text-sm leading-relaxed text-on-surface-muted">
                    {bio}
                  </p>
                )}
              </Card>

              <Card variant="outlined" className="min-w-0 space-y-4 p-4 sm:p-5">
                <h2 className="text-sm font-semibold text-on-surface">Bidang dan reputasi</h2>
                <Badge variant="blue" className="w-fit max-w-full rounded-full break-words">
                  {profile.category}
                </Badge>
                <div className="space-y-3 border-t border-outline pt-3">
                  <p className="flex min-w-0 items-center gap-2 text-sm text-on-surface-muted">
                    <Star className="size-4 shrink-0 text-primary" aria-hidden="true" />
                    <span>
                      <strong className="text-on-surface">{profile.stats.rating} / 5</strong>
                      {" "}dari ulasan pelanggan
                    </span>
                  </p>
                  <p className="flex min-w-0 items-center gap-2 text-sm text-on-surface-muted">
                    <Check className="size-4 shrink-0 text-primary" aria-hidden="true" />
                    <span>Melayani {profile.stats.customers} pelanggan</span>
                  </p>
                  <p className="flex min-w-0 items-center gap-2 text-sm text-on-surface-muted">
                    <CalendarDays className="size-4 shrink-0 text-primary" aria-hidden="true" />
                    <span>{profile.services.length} layanan tersedia di katalog</span>
                  </p>
                </div>
              </Card>
            </div>
          </div>
        )}
      </div>

      <BottomDrawer
        open={isFilterDrawerOpen}
        onClose={() => setIsFilterDrawerOpen(false)}
        title="Filter postingan bisnis"
        showPrimaryExpandButton
        primaryContent={
          <>
            <span className="inline-flex items-center gap-2 rounded-full bg-tonal px-3 py-2 text-sm font-medium text-on-tonal">
              <Filter className="size-4" aria-hidden="true" />
              {activeFilterLabel}
            </span>
            <span className="inline-flex items-center rounded-full bg-tonal px-3 py-2 text-sm font-medium text-on-tonal">
              {exploreFilter}
            </span>
            <span className="inline-flex items-center rounded-full bg-tonal px-3 py-2 text-sm font-medium text-on-tonal">
              {sortLabel}
            </span>
          </>
        }
      >
        <div className="space-y-6">
          <fieldset>
            <legend className="mb-2 text-sm font-semibold text-on-surface">Jenis postingan</legend>
            <div className="flex flex-wrap gap-2">
              {POST_SOURCE_OPTIONS.map(({ value, label }) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={postSourceFilter === value}
                  onClick={() => setPostSourceFilter(value)}
                  className={cn(
                    "rounded-full border px-4 py-2 text-sm transition",
                    postSourceFilter === value
                      ? "border-primary bg-tonal font-medium text-on-tonal"
                      : "border-outline text-on-surface-muted hover:bg-surface",
                  )}
                >
                  {label}
                </button>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend className="mb-2 text-sm font-semibold text-on-surface">Jelajahi</legend>
            <div className="flex flex-wrap gap-2">
              {EXPLORE_FILTERS.map((filter) => (
                <button
                  key={filter}
                  type="button"
                  aria-pressed={exploreFilter === filter}
                  onClick={() => setExploreFilter(filter)}
                  className={cn(
                    "rounded-full border px-4 py-2 text-sm transition",
                    exploreFilter === filter
                      ? "border-primary bg-tonal font-medium text-on-tonal"
                      : "border-outline text-on-surface-muted hover:bg-surface",
                  )}
                >
                  {filter}
                </button>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend className="mb-2 text-sm font-semibold text-on-surface">Urutan waktu</legend>
            <div className="flex gap-2">
              {([
                ["newest", "Terbaru"],
                ["oldest", "Terlama"],
              ] as const).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={sortOrder === value}
                  onClick={() => setSortOrder(value)}
                  className={cn(
                    "rounded-full border px-4 py-2 text-sm transition",
                    sortOrder === value
                      ? "border-primary bg-tonal font-medium text-on-tonal"
                      : "border-outline text-on-surface-muted hover:bg-surface",
                  )}
                >
                  {label}
                </button>
              ))}
            </div>
          </fieldset>
        </div>
      </BottomDrawer>
    </section>
  );
}
