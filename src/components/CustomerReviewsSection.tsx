import { useState } from 'react';
import { ArrowRight, Check, MessageSquarePlus } from 'lucide-react';
import { UI_COPY } from '../i18n/translations';
import type {
  Language,
  Product,
  ProductReview,
  RatingSummary,
} from '../types/store';
import {
  ReviewSubmissionForm,
  StarRatingRow,
  VerifiedAuthorLine,
} from './ReviewFormAndStars';

interface CustomerReviewsSectionProps {
  lang: Language;
  products: Product[];
  reviews: ProductReview[];
  ratingSummary: RatingSummary;
  onSelectProductById: (productId: number) => void;
  onReviewCreated: (review: ProductReview, summary: RatingSummary) => void;
}

export function CustomerReviewsSection({
  lang,
  products,
  reviews,
  ratingSummary,
  onSelectProductById,
  onReviewCreated,
}: CustomerReviewsSectionProps) {
  const copy = UI_COPY[lang];
  const [formOpen, setFormOpen] = useState(false);
  const [justSubmitted, setJustSubmitted] = useState(false);

  const visibleReviews = reviews.slice(0, 6);

  return (
    <section
      id="customer-reviews"
      className="py-10 md:py-14 bg-[#FFFDF9] dark:bg-[#153033] border-y border-[#DFD3BE] dark:border-[#24474B]"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-8">
        {/* Summary & Breakdown Header */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-start">
          <div className="lg:col-span-6 space-y-3">
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#134E52] dark:text-[#D4844A] text-balance">
              {copy.reviewsSectionTitle}
            </h2>
            <p className="text-sm text-[#555E63] dark:text-[#B5C7C4] leading-relaxed max-w-xl">
              {copy.reviewsSectionSubtitle}
            </p>

            <div className="pt-2 flex flex-wrap items-center gap-4">
              <div className="flex items-baseline gap-2">
                <span className="font-display text-4xl sm:text-5xl font-bold text-[#222629] dark:text-[#F5EFE6] tabular-nums leading-none">
                  {ratingSummary.totalReviews > 0
                    ? ratingSummary.averageRating.toFixed(1)
                    : '—'}
                </span>
                <span className="text-xs font-medium text-[#555E63] dark:text-[#B5C7C4]">
                  {copy.ratingOutOfFive}
                </span>
              </div>

              <div className="space-y-1">
                <StarRatingRow
                  rating={ratingSummary.averageRating}
                  size="md"
                />
                <p className="text-xs text-[#555E63] dark:text-[#B5C7C4] tabular-nums">
                  {copy.basedOnReviews(ratingSummary.totalReviews)}
                </p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6 space-y-4">
            <div className="space-y-2">
              {ratingSummary.distribution.map((row) => {
                const pct =
                  ratingSummary.totalReviews > 0
                    ? Math.round((row.count / ratingSummary.totalReviews) * 100)
                    : 0;
                return (
                  <div
                    key={row.stars}
                    className="flex items-center gap-3 text-xs tabular-nums"
                  >
                    <span className="w-12 text-[#222629] dark:text-[#F5EFE6] font-medium shrink-0">
                      {row.stars} ★
                    </span>
                    <div className="flex-1 h-2 rounded-full bg-[#EFE8DA] dark:bg-[#0E2224] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#134E52] dark:bg-[#2A8C92] transition-all duration-300"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="w-8 text-right text-[#555E63] dark:text-[#B5C7C4]">
                      {row.count}
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => {
                  setFormOpen((v) => !v);
                  setJustSubmitted(false);
                }}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-[#134E52] hover:bg-[#0E3C3F] dark:bg-[#2A8C92] dark:hover:bg-[#23777C] dark:border dark:border-[#D4844A]/45 text-[#FFFDF9] text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap"
              >
                <MessageSquarePlus className="w-4 h-4 shrink-0" />
                <span>
                  {formOpen ? copy.cancelReviewBtn : copy.writeReviewBtn}
                </span>
              </button>

              {justSubmitted && (
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1A6356] dark:text-[#7ED6C5]">
                  <Check className="w-4 h-4 shrink-0" />
                  <span>{copy.reviewSuccessMsg}</span>
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Inline Review Submission Form */}
        {formOpen && (
          <ReviewSubmissionForm
            lang={lang}
            products={products}
            onCancel={() => setFormOpen(false)}
            onSuccess={(review, summary) => {
              onReviewCreated(review, summary);
              setFormOpen(false);
              setJustSubmitted(true);
            }}
          />
        )}

        {/* Shopper Testimonials Grid */}
        {visibleReviews.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
            {visibleReviews.map((review) => {
              const linkedProduct = review.productId
                ? products.find((p) => p.id === review.productId)
                : undefined;

              return (
                <article
                  key={review.id}
                  className="p-5 rounded-2xl bg-[#F8F4EC] dark:bg-[#0E2224] border border-[#DFD3BE] dark:border-[#24474B] flex flex-col justify-between gap-4"
                >
                  <div className="space-y-2.5">
                    <StarRatingRow rating={review.rating} size="sm" />

                    {review.title && (
                      <h3 className="font-display text-lg font-semibold text-[#222629] dark:text-[#F5EFE6] leading-snug">
                        {review.title}
                      </h3>
                    )}

                    <p className="text-sm text-[#222629]/90 dark:text-[#F5EFE6]/90 leading-relaxed">
                      “{review.comment}”
                    </p>
                  </div>

                  <div className="pt-3 border-t border-[#DFD3BE] dark:border-[#24474B] space-y-2">
                    <VerifiedAuthorLine review={review} lang={lang} />

                    {review.productTitleSnapshot && (
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="text-[#555E63] dark:text-[#B5C7C4] truncate">
                          {review.productTitleSnapshot}
                        </span>
                        {linkedProduct && (
                          <button
                            type="button"
                            onClick={() => onSelectProductById(linkedProduct.id)}
                            className="inline-flex items-center gap-1 font-semibold text-[#134E52] dark:text-[#D4844A] hover:underline whitespace-nowrap shrink-0"
                          >
                            <span>{copy.viewReviewedOutfit}</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
