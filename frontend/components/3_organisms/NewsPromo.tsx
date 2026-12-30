import { Card } from "@/components/1_atoms";
import { Carousel } from "@/components/2_molecules";

interface PromoItem {
    id: string;
    title: string;
    subtitle: string;
}

export function NewsPromo({ promos }: { promos: PromoItem[] }) {
    return (
        <section aria-labelledby="news-promo-heading" className="space-y-3">
            <h2
                className="text-lg font-semibold tracking-tight text-[#202124]"
                id="news-promo-heading"
            >
                News & Promo
            </h2>
            <Carousel
                orientation="horizontal"
                displayMode="autoscroll"
                autoScrollIntervalMs={5000}
                totalDots={promos.length}
                ariaLabel="Berita dan promo"
                itemLabel="berita"
                arrowInset={5}
                contentInset={16}
            >
                {promos.map((promo) => (
                    <Card
                        key={promo.id}
                        className="w-full shrink-0 snap-start bg-surface-high p-5"
                    >
                        <h3 className="text-base font-semibold text-on-surface">{promo.title}</h3>
                        <p className="mt-1 text-xs text-on-surface-muted">{promo.subtitle}</p>
                    </Card>
                ))}
            </Carousel>
        </section>
    );
}