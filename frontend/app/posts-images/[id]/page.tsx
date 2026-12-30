import Link from "next/link";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { POST_IMAGES } from "@/lib/post-images";
import type { PostArtwork } from "@/components/2_molecules/FeedPostCard";

export const instant = false;

export default async function PostImagesPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ artwork?: string; index?: string; count?: string }>;
}) {
  const { id } = await params;
  const { artwork: artworkParam = "decor", index: indexParam = "0", count: countParam } = await searchParams;
  const artwork = artworkParam in POST_IMAGES ? (artworkParam as PostArtwork) : "decor";
  const requestedCount = Number.parseInt(countParam ?? "0", 10);
  const images = requestedCount > 0
    ? POST_IMAGES[artwork].slice(0, Math.min(requestedCount, POST_IMAGES[artwork].length))
    : [...POST_IMAGES[artwork]];
  const requestedIndex = Number.parseInt(indexParam, 10);
  const index = Number.isFinite(requestedIndex)
    ? Math.min(Math.max(requestedIndex, 0), images.length - 1)
    : 0;

  return (
    <main className="flex min-h-dvh flex-col bg-black text-white">
      <header className="absolute inset-x-0 top-0 z-20 flex h-16 items-center justify-end px-4 sm:px-6">
        <Link
          href={`/posts?post=${encodeURIComponent(id)}`}
          aria-label="Tutup gambar"
          className="grid size-10 place-items-center rounded-full bg-black/55 text-white backdrop-blur transition hover:bg-black/75"
        >
          <X className="size-5" aria-hidden="true" />
        </Link>
      </header>
      <section className="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden pb-10">
        <img
          src={images[index]}
          alt={`Gambar ${index + 1} dari postingan`}
          className="absolute inset-0 h-full w-full scale-125 object-cover blur-3xl opacity-70"
        />
        <img
          src={images[index]}
          alt={`Gambar ${index + 1} dari postingan`}
          className="relative z-[1] max-h-[calc(100dvh-8rem)] w-auto max-w-[calc(100%-5rem)] object-contain"
        />
        {index > 0 && (
          <Link
            href={`/posts-images/${encodeURIComponent(id)}?artwork=${artwork}&count=${images.length}&index=${index - 1}`}
            aria-label="Gambar sebelumnya"
            className="absolute left-3 z-10 grid size-10 place-items-center rounded-full bg-white/90 text-black"
          >
            <ChevronLeft className="size-5" aria-hidden="true" />
          </Link>
        )}
        {index < images.length - 1 && (
          <Link
            href={`/posts-images/${encodeURIComponent(id)}?artwork=${artwork}&count=${images.length}&index=${index + 1}`}
            aria-label="Gambar berikutnya"
            className="absolute right-3 z-10 grid size-10 place-items-center rounded-full bg-white/90 text-black"
          >
            <ChevronRight className="size-5" aria-hidden="true" />
          </Link>
        )}
      </section>
      <nav
        aria-label="Indikator gambar"
        className="absolute bottom-5 left-1/2 z-20 flex -translate-x-1/2 items-center gap-2"
      >
        {images.map((_, dotIndex) => (
          <Link
            key={dotIndex}
            href={`/posts-images/${encodeURIComponent(id)}?artwork=${artwork}&count=${images.length}&index=${dotIndex}`}
            aria-label={`Tampilkan gambar ${dotIndex + 1}`}
            aria-current={dotIndex === index ? "true" : undefined}
            className={
              dotIndex === index
                ? "h-2 w-6 rounded-full bg-white"
                : "size-2 rounded-full bg-white/50"
            }
          />
        ))}
      </nav>
    </main>
  );
}
