"use client";

import Link from "next/link";
import Image from "next/image";
import {
  Camera,
  Flower2,
  Heart,
  Music2,
  Utensils,
  type LucideIcon,
} from "lucide-react";
import type { PostArtwork } from "./FeedPostCard";
import { Carousel } from "./SnapCarousel";
import { cn } from "@/lib/utils";

const ARTWORKS: Record<PostArtwork, { icon: LucideIcon; gradient: string }> = {
  wedding: { icon: Heart, gradient: "from-rose-100 via-orange-50 to-amber-100" },
  decor: { icon: Flower2, gradient: "from-emerald-100 via-teal-50 to-rose-100" },
  catering: { icon: Utensils, gradient: "from-amber-100 via-orange-50 to-lime-100" },
  music: { icon: Music2, gradient: "from-violet-100 via-indigo-50 to-sky-100" },
  photography: { icon: Camera, gradient: "from-sky-100 via-cyan-50 to-lime-100" },
};

export function ImageCarousel({
  artwork,
  category,
  imageCount,
  imageUrls,
  size = "card",
  imageGalleryHref,
}: {
  artwork: PostArtwork;
  category: string;
  imageCount: number;
  imageUrls: string[];
  size?: "card" | "detail";
  imageGalleryHref?: string;
}) {
  void size;
  const hasImages = imageUrls.length > 0;
  const count = imageCount > 0 ? Math.max(imageUrls.length, 1) : 1;
  const ArtworkIcon = ARTWORKS[artwork].icon;

  return (
    <Carousel
      totalDots={count}
      ariaLabel={`Galeri postingan ${category}`}
      itemLabel="foto"
      className="mt-4"
      arrowInset={5}
      contentInset={0}
    >
      {Array.from({ length: count }, (_, index) => {
        const imageUrl = imageUrls[index];
        const slide = (
          <div
            role="img"
            aria-label={
              hasImages
                ? `Foto ${index + 1} dari ${count} untuk ${category}`
                : `Ilustrasi ${category}`
            }
            className={cn(
              "relative grid w-full shrink-0 place-items-center overflow-hidden rounded-3xl snap-start",
              "bg-surface-high",
            )}
          >
            {imageUrl && (
              <div
                aria-hidden="true"
                className="absolute inset-0 overflow-hidden"
              >
                <Image
                  width={1200}
                  height={900}
                  unoptimized
                  src={imageUrl}
                  alt=""
                  className="h-full w-full scale-110 object-cover blur-3xl saturate-125"
                />
              </div>
            )}
            <div
              className={cn(
                "relative z-[1] grid place-items-center overflow-hidden",
                "w-[calc(100%-76px)]",
              )}
            >
              {imageUrl ? (
                imageGalleryHref ? (
                  <Link
                    href={`${imageGalleryHref}&index=${index}`}
                    aria-label={`Buka foto ${index + 1} layar penuh`}
                    className="block h-full w-full"
                  >
                    <Image
                      width={1200}
                      height={900}
                      unoptimized
                      src={imageUrl}
                      alt={hasImages ? `Foto ${index + 1} dari ${count} untuk ${category}` : `Ilustrasi ${category}`}
                      className="block h-auto w-full object-contain"
                    />
                  </Link>
                ) : (
                  <Image
                    width={1200}
                    height={900}
                    unoptimized
                    src={imageUrl}
                    alt={hasImages ? `Foto ${index + 1} dari ${count} untuk ${category}` : `Ilustrasi ${category}`}
                    className="block h-auto w-full object-contain"
                  />
                )
              ) : (
                <div className="grid h-64 w-full place-items-center sm:h-[26rem]">
                  <ArtworkIcon className="size-8" aria-hidden="true" />
                </div>
              )}
            </div>
          </div>
        );

        return (
          <div key={index} className="w-full shrink-0 snap-start">
            {slide}
          </div>
        );
      })}
    </Carousel>
  );
}
