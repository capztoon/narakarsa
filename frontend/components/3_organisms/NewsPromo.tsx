import Link from "next/link";
import { Card } from "@/components/1_atoms";
import { Carousel, EmptyState } from "@/components/2_molecules";
import type { FeedPostData } from "@/components/2_molecules/FeedPostCard";

export function NewsPromo({
  promos,
  isLoading = false,
  error = "",
}: {
  promos: FeedPostData[];
  isLoading?: boolean;
  error?: string;
}) {
  return (
    <section aria-labelledby="news-promo-heading" className="space-y-3">
      <h2
        className="text-lg font-semibold tracking-tight text-[#202124]"
        id="news-promo-heading"
      >
        News &amp; Promo
      </h2>
      {isLoading ? (
        <p className="text-sm text-on-surface-muted" role="status">
          Memuat promo...
        </p>
      ) : error ? (
        <EmptyState title="Promo belum dapat dimuat" description={error} />
      ) : promos.length === 0 ? (
        <EmptyState
          title="Belum ada promo"
          description="Promo vendor akan muncul di sini."
        />
      ) : (
        <Carousel
          orientation="horizontal"
          displayMode="autoscroll"
          autoScrollIntervalMs={5000}
          totalDots={promos.length}
          ariaLabel="Promo vendor"
          itemLabel="promo"
          arrowInset={5}
          contentInset={16}
        >
          {promos.map((promo) => (
            <Link
              key={promo.id}
              href={`/posts?post=${encodeURIComponent(promo.id)}`}
              className="w-full shrink-0 snap-start"
            >
              <Card className="h-full bg-surface-high p-5">
                <p className="text-xs font-medium text-primary">{promo.category}</p>
                <h3 className="mt-1 text-base font-semibold text-on-surface">
                  {promo.author}
                </h3>
                <p className="mt-1 line-clamp-3 text-xs text-on-surface-muted">
                  {promo.body}
                </p>
              </Card>
            </Link>
          ))}
        </Carousel>
      )}
    </section>
  );
}
