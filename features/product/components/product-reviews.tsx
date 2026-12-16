import { ReadMore } from "@/components/shared/read-more";
import { formatDate } from "@/lib/format";
import type { RatingBreakdown, Review } from "@/types/catalog";

import { RatingStars } from "./rating-stars";
import { WriteReview } from "./write-review";

type ProductReviewsProps = {
  productId: string;
  reviews: Review[];
  breakdown: RatingBreakdown;
};

const stars = [5, 4, 3, 2, 1] as const;

const card = "rounded-xl bg-surface";
const greyButton =
  "inline-flex h-14.5 items-center justify-center md:rounded-lg rounded-md bg-surface px-6 text-base font-medium text-ink transition-colors hover:bg-surface/70";

export function ProductReviews({
  productId,
  reviews,
  breakdown,
}: ProductReviewsProps) {
  const remaining = Math.max(0, breakdown.total - reviews.length);
  const empty = breakdown.total === 0;

  return (
    <section
      aria-labelledby="reviews-heading"
      className="space-y-5 2xl:space-y-6"
    >
      <div className="flex sm:flex-row flex-col sm:items-center justify-between gap-4">
        <div>
          <h2
            id="reviews-heading"
            className="text-xl font-semibold text-ink 2xl:text-[28px] 2xl:leading-tight"
          >
            Customer Reviews
          </h2>
          <p className="mt-1 text-xs text-ink-muted 2xl:mt-2.5 2xl:text-base">
            What verified buyers say about this product.
          </p>
        </div>
        {!empty && <WriteReview productId={productId} />}
      </div>

      {empty && (
        <div
          className={`${card} flex flex-col items-center gap-3 px-5 py-10 text-center`}
        >
          <span aria-hidden className="text-4xl leading-none text-rating">
            ★
          </span>
          <p className="text-lg font-semibold text-ink">No reviews yet</p>
          <p className="max-w-sm text-sm text-ink-muted">
            Be the first to review this product and help other shoppers decide.
          </p>
          <WriteReview
            productId={productId}
            className="mt-2 h-12.5 bg-brand px-8 text-white hover:bg-brand/90"
          />
        </div>
      )}

      {!empty && (
        <div className={`${card} flex items-center gap-5 p-5`}>
          <div className="w-26 shrink-0 text-center">
            <p className="font-price text-4xl font-bold text-ink 2xl:text-[56px] 2xl:leading-17.25">
              {breakdown.average}
            </p>
            <RatingStars
              value={breakdown.average}
              className="text-sm 2xl:text-base"
            />
            <p className="mt-2 text-xs text-ink-muted 2xl:mt-5 2xl:text-base">
              {breakdown.total} reviews
            </p>
          </div>
          <ul className="flex-1 space-y-2">
            {stars.map((star) => (
              <li
                key={star}
                className="flex items-center gap-2 text-xs text-ink-muted 2xl:text-base"
              >
                <span className="w-7 shrink-0 flex items-center gap-1">
                  {star} <span className="text-rating">★</span>
                </span>
                <span className="h-2 flex-1 overflow-hidden rounded-full bg-white 2xl:h-3.25">
                  <span
                    className="block h-full rounded-full bg-rating"
                    style={{ width: `${breakdown.distribution[star]}%` }}
                  />
                </span>
                <span className="w-9 shrink-0 text-right">
                  {breakdown.distribution[star]}%
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <ul className="space-y-4">
        {reviews.map((review) => (
          <li key={review.id} className={`${card} p-5`}>
            <div className="flex sm:flex-row flex-col sm:items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <span className="grid size-14 shrink-0 place-items-center rounded-full bg-brand text-base font-semibold text-white">
                  {review.author.charAt(0)}
                </span>
                <div>
                  <p className="text-base font-semibold text-ink">
                    {review.author}
                  </p>
                  <p className="text-base text-ink-muted">
                    {formatDate(review.createdAt)}
                  </p>
                </div>
              </div>
              <RatingStars value={review.rating} className="text-base" />
            </div>
            <ReadMore
              text={review.body}
              lines={3}
              fadeFrom="from-surface"
              className="mt-4 text-base text-ink-muted"
            />
          </li>
        ))}
      </ul>

      {remaining > 0 && (
        <button type="button" className={`${greyButton} w-full`}>
          Show more reviews ({Math.min(remaining, 10)} more)
        </button>
      )}
    </section>
  );
}
