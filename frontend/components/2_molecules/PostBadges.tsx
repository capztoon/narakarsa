import { Badge } from "../1_atoms";

export function PostBadges({
  category,
  isPromotion,
}: {
  category?: string;
  isPromotion: boolean;
}) {
  if (!category && !isPromotion) return null;

  return (
    <div className="flex shrink-0 items-center gap-1.5">
      {category && (
        <Badge className="max-w-24 truncate rounded-full">{category}</Badge>
      )}
      {isPromotion && (
        <Badge variant="warning" className="rounded-full">
          Promo
        </Badge>
      )}
    </div>
  );
}
