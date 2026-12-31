import Image from "next/image";
import { Camera, MapPin, Pencil, ShieldCheck, Store } from "lucide-react";
import { Avatar, Badge, Button, Card } from "@/components/1_atoms";
import type { ProfileData } from "@/lib/profile-data";
import type { ReactNode } from "react";

export function ProfileIdentityCard({
  profile,
  onAction,
  isVerified = true,
  displayName = profile.name,
  actionLabel = "Profil bisnis",
  actionIcon = <Pencil className="h-4 w-4" aria-hidden="true" />,
  avatarSrc,
  onAvatarChange,
  coverSrc,
  onCoverChange,
  statusControl,
  secondaryAction,
}: {
  profile: ProfileData;
  onAction?: () => void;
  isVerified?: boolean;
  displayName?: string;
  actionLabel?: string;
  actionIcon?: ReactNode;
  avatarSrc?: string | null;
  onAvatarChange?: (file: File) => void;
  coverSrc?: string | null;
  onCoverChange?: (file: File) => void;
  statusControl?: ReactNode;
  secondaryAction?: ReactNode;
}) {
  const avatarInputId = `profile-photo-${profile.username}`;
  const coverInputId = `profile-cover-${profile.username}`;
  const verificationBadge = (
    <Badge variant="blue" className="shrink-0 gap-1 rounded-full">
      <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
      Terverifikasi
    </Badge>
  );

  return (
    <Card
      variant="outlined"
      className="min-w-0 overflow-hidden bg-gradient-to-br from-white via-white to-tonal/50 p-0"
    >
      <div className="relative h-36 bg-gradient-to-r from-[#d3e3fd] via-[#e8f0fe] to-[#fce8b2] sm:h-48">
        {coverSrc && (
          <Image
            src={coverSrc}
            alt={`${displayName} foto sampul`}
            fill
            unoptimized
            sizes="100vw"
            className="object-cover"
          />
        )}
        {onCoverChange && (
          <>
            <label
              htmlFor={coverInputId}
              title="Edit foto sampul"
              className="absolute bottom-3 right-3 inline-flex h-9 cursor-pointer items-center gap-2 rounded-full bg-white px-3 text-xs font-medium text-on-surface shadow-sm transition hover:bg-surface-high focus-within:ring-2 focus-within:ring-primary"
            >
              <Camera className="size-4" aria-hidden="true" />
              <span className="hidden sm:inline">Edit foto sampul</span>
              <span className="sr-only sm:hidden">Edit foto sampul</span>
            </label>
            <input
              id={coverInputId}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="sr-only"
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (file) onCoverChange(file);
                event.target.value = "";
              }}
            />
          </>
        )}
        {statusControl && (
          <div className="absolute left-3 top-3 z-20 sm:left-6">{statusControl}</div>
        )}
      </div>
      <div className="flex min-w-0 flex-col gap-3 px-4 py-5 sm:px-6 sm:py-5">
        <div className="flex min-w-0 flex-col items-center gap-3 text-center sm:flex-row sm:items-center sm:gap-4 sm:text-left">
          <div className="relative shrink-0 rounded-full border-4 border-white">
            <Avatar
              src={avatarSrc}
              name={displayName}
              size="lg"
              className="h-[4.5rem] w-[4.5rem] text-xl sm:h-28 sm:w-28"
            />
            {onAvatarChange && (
              <>
                <label
                  htmlFor={avatarInputId}
                  title="Ganti foto profil"
                  className="absolute bottom-0 right-0 grid size-8 cursor-pointer place-items-center rounded-full border-2 border-white bg-surface-high text-on-surface transition hover:bg-tonal focus-within:ring-2 focus-within:ring-primary"
                >
                  <Camera className="size-4" aria-hidden="true" />
                  <span className="sr-only">Ganti foto profil</span>
                </label>
                <input
                  id={avatarInputId}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="sr-only"
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    if (file) onAvatarChange(file);
                    event.target.value = "";
                  }}
                />
              </>
            )}
          </div>
          <div className="w-full min-w-0 flex-1">
            <h1 className="min-w-0 break-words text-xl font-semibold tracking-tight text-on-surface sm:text-2xl">
              {displayName}
            </h1>
            <div className="mt-1 flex min-w-0 flex-wrap items-center justify-center gap-x-2 gap-y-1 sm:justify-start">
              {isVerified && verificationBadge}
              <p className="break-all text-sm text-on-surface-muted">@{profile.username}</p>
            </div>
            <div className="mt-2 flex min-w-0 flex-wrap items-center justify-center gap-x-3 gap-y-1 text-xs text-on-surface-muted sm:justify-start sm:text-sm">
              <span className="inline-flex min-w-0 items-center gap-1">
                <Store className="h-4 w-4" aria-hidden="true" />
                <span className="min-w-0 break-words">{profile.category}</span>
              </span>
              <span className="inline-flex min-w-0 items-center gap-1">
                <MapPin className="h-4 w-4" aria-hidden="true" />
                <span className="min-w-0 break-words">{profile.location}</span>
              </span>
            </div>
          </div>
        </div>
        <div className="flex w-full shrink-0 justify-end gap-2">
          {secondaryAction && (
            <div className="min-w-0 flex-1 sm:flex-none">{secondaryAction}</div>
          )}
          {onAction && (
            <Button
              type="button"
              variant="outlined"
              size="sm"
              onClick={onAction}
              className="min-w-0 flex-1 sm:flex-none sm:w-auto"
            >
              {actionIcon}
              {actionLabel}
            </Button>
          )}
        </div>
      </div>
    </Card>
  );
}
