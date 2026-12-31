"use client";

import { Suspense, useEffect, useState } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import Image from "next/image";
import { ChevronLeft, ChevronRight, LoaderCircle, X } from "lucide-react";
import type { FeedPostData } from "@/components/2_molecules/FeedPostCard";
import { getPost } from "@/services/post.service";

export default function PostImagesPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-dvh items-center justify-center bg-black text-white">
          <p className="text-sm text-white/75" role="status">Memuat gambar...</p>
        </main>
      }
    >
      <PostImagesContent />
    </Suspense>
  );
}

function PostImagesContent() {
  const params = useParams<{ id: string }>();
  const postId = params.id;
  const router = useRouter();
  const searchParams = useSearchParams();
  const [post, setPost] = useState<FeedPostData | null>(null);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    getPost(postId, controller.signal)
      .then(setPost)
      .catch((loadError: unknown) => {
        if (loadError instanceof Error && loadError.name === "AbortError") return;
        setError(loadError instanceof Error ? loadError.message : "Gambar gagal dimuat.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsLoading(false);
      });
    return () => controller.abort();
  }, [postId]);

  const indexParam = Number.parseInt(searchParams.get("index") ?? "0", 10);
  const requestedIndex = Number.isFinite(indexParam) ? indexParam : 0;
  const index = post?.images.length
    ? Math.min(Math.max(requestedIndex, 0), post.images.length - 1)
    : 0;

  function navigateToImage(nextIndex: number) {
    router.push(
      `/posts-images/${encodeURIComponent(postId)}?index=${nextIndex}`,
      { scroll: false },
    );
  }

  return (
    <main className="flex min-h-dvh flex-col bg-black text-white">
      <header className="absolute inset-x-0 top-0 z-20 flex h-16 items-center justify-end px-4 sm:px-6">
        <button
          type="button"
          onClick={() => router.push(`/posts?post=${encodeURIComponent(postId)}`)}
          aria-label="Tutup gambar"
          className="grid size-10 place-items-center rounded-full bg-black/55 text-white backdrop-blur transition hover:bg-black/75"
        >
          <X className="size-5" aria-hidden="true" />
        </button>
      </header>
      <section className="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden pb-10">
        {isLoading ? (
          <div className="flex items-center gap-2 text-sm text-white/75" role="status">
            <LoaderCircle className="size-5 animate-spin" aria-hidden="true" />
            Memuat gambar...
          </div>
        ) : error ? (
          <p className="px-6 text-center text-sm text-white" role="alert">{error}</p>
        ) : post?.images.length ? (
          <>
            <Image
              fill
              sizes="100vw"
              unoptimized
              src={post.images[index]}
              alt=""
              aria-hidden="true"
              className="absolute inset-0 h-full w-full scale-125 object-cover blur-3xl opacity-70"
            />
            <Image
              width={1600}
              height={1200}
              unoptimized
              src={post.images[index]}
              alt={`Gambar ${index + 1} dari postingan ${post.author}`}
              className="relative z-[1] max-h-[calc(100dvh-8rem)] w-auto max-w-[calc(100%-5rem)] object-contain"
            />
            {index > 0 && (
              <button
                type="button"
                onClick={() => navigateToImage(index - 1)}
                aria-label="Gambar sebelumnya"
                className="absolute left-3 z-10 grid size-10 place-items-center rounded-full bg-white/90 text-black"
              >
                <ChevronLeft className="size-5" aria-hidden="true" />
              </button>
            )}
            {index < post.images.length - 1 && (
              <button
                type="button"
                onClick={() => navigateToImage(index + 1)}
                aria-label="Gambar berikutnya"
                className="absolute right-3 z-10 grid size-10 place-items-center rounded-full bg-white/90 text-black"
              >
                <ChevronRight className="size-5" aria-hidden="true" />
              </button>
            )}
          </>
        ) : (
          <p className="px-6 text-center text-sm text-white/75">
            Postingan ini belum memiliki gambar.
          </p>
        )}
      </section>
      {post && post.images.length > 1 && (
        <nav
          aria-label="Indikator gambar"
          className="absolute bottom-5 left-1/2 z-20 flex -translate-x-1/2 items-center gap-2"
        >
          {post.images.map((_, dotIndex) => (
            <button
              key={dotIndex}
              type="button"
              onClick={() => navigateToImage(dotIndex)}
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
      )}
    </main>
  );
}
