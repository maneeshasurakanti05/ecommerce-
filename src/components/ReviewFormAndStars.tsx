import { useState, type FormEvent } from 'react';
import { Check, ShieldCheck, Star } from 'lucide-react';
import { UI_COPY } from '../i18n/translations';
import type {
  Language,
  Product,
  ProductReview,
  RatingSummary,
} from '../types/store';

export function StarRatingRow({
  rating,
  size = 'sm',
}: {
  rating: number;
  size?: 'xs' | 'sm' | 'md';
}) {
  const rounded = Math.round(rating);
  const iconClass =
    size === 'xs'
      ? 'w-3.5 h-3.5'
      : size === 'md'
        ? 'w-5 h-5'
        : 'w-4 h-4';

  return (
    <span
      className="inline-flex items-center gap-0.5 shrink-0"
      aria-label={`${rating} out of 5 stars`}
    >
      {[1, 2, 3, 4, 5].map((star) => (
        <Star
          key={star}
          className={`${iconClass} ${
            star <= rounded
              ? 'fill-[#B86B35] text-[#B86B35] dark:fill-[#D4844A] dark:text-[#D4844A]'
              : 'fill-transparent text-[#DFD3BE] dark:text-[#24474B]'
          }`}
        />
      ))}
    </span>
  );
}

interface ReviewSubmissionFormProps {
  lang: Language;
  fixedProductId?: number | null;
  products?: Product[];
  onSuccess: (review: ProductReview, ratingSummary: RatingSummary) => void;
  onCancel: () => void;
}

export function ReviewSubmissionForm({
  lang,
  fixedProductId = null,
  products = [],
  onSuccess,
  onCancel,
}: ReviewSubmissionFormProps) {
  const copy = UI_COPY[lang];
  const [rating, setRating] = useState<number>(5);
  const [selectedProductId, setSelectedProductId] = useState<string>(
    fixedProductId ? String(fixedProductId) : '',
  );
  const [reviewerName, setReviewerName] = useState('');
  const [reviewerCity, setReviewerCity] = useState('');
  const [bookingRef, setBookingRef] = useState('');
  const [title, setTitle] = useState('');
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSubmitting(true);

    try {
      const targetProductId =
        fixedProductId !== null
          ? fixedProductId
          : selectedProductId
            ? Number(selectedProductId)
            : null;

      const res = await fetch('/api/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          productId: targetProductId,
          reviewerName,
          reviewerCity,
          rating,
          title,
          comment,
          bookingRef,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Could not publish review. Please check fields.');
        return;
      }

      setReviewerName('');
      setReviewerCity('');
      setBookingRef('');
      setTitle('');
      setComment('');
      onSuccess(data.review, data.ratingSummary);
    } catch {
      setErrorMsg('Network error. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl border border-[#DFD3BE] dark:border-[#24474B] bg-[#F8F4EC] dark:bg-[#0E2224] p-4 sm:p-5 space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-sm font-semibold text-[#222629] dark:text-[#F5EFE6]">
          {copy.reviewRatingLabel}
        </span>
        <div
          className="inline-flex items-center gap-1"
          role="radiogroup"
          aria-label={copy.reviewRatingLabel}
        >
          {[1, 2, 3, 4, 5].map((star) => {
            const active = star <= rating;
            return (
              <button
                key={star}
                type="button"
                role="radio"
                aria-checked={rating === star}
                aria-label={copy.starsLabel(star)}
                onClick={() => setRating(star)}
                className="min-h-[44px] min-w-[40px] px-1 rounded-lg flex items-center justify-center hover:bg-[#EFE8DA] dark:hover:bg-[#153033] transition-colors"
              >
                <Star
                  className={`w-6 h-6 transition-transform ${
                    active
                      ? 'fill-[#B86B35] text-[#B86B35] dark:fill-[#D4844A] dark:text-[#D4844A] scale-105'
                      : 'text-[#DFD3BE] dark:text-[#24474B]'
                  }`}
                />
              </button>
            );
          })}
        </div>
      </div>

      {errorMsg && (
        <div className="p-3 rounded-xl bg-[#A84A28]/10 dark:bg-[#A84A28]/25 border border-[#A84A28]/30 dark:border-[#F2A388]/35 text-xs text-[#A84A28] dark:text-[#F2A388] font-medium">
          {errorMsg}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-medium text-[#222629] dark:text-[#F5EFE6] mb-1">
            {copy.reviewNameLabel} *
          </label>
          <input
            type="text"
            required
            minLength={2}
            maxLength={60}
            value={reviewerName}
            onChange={(e) => setReviewerName(e.target.value)}
            placeholder={copy.reviewNamePlaceholder}
            className="w-full min-h-[44px] px-3 rounded-xl border border-[#DFD3BE] dark:border-[#24474B] bg-[#FFFDF9] dark:bg-[#153033] text-base sm:text-sm text-[#222629] dark:text-[#F5EFE6] placeholder:text-[#555E63]/70 dark:placeholder:text-[#B5C7C4]/60 focus:outline-none focus:border-[#134E52] dark:focus:border-[#D4844A]"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-[#222629] dark:text-[#F5EFE6] mb-1">
            {copy.reviewCityLabel}
          </label>
          <input
            type="text"
            maxLength={50}
            value={reviewerCity}
            onChange={(e) => setReviewerCity(e.target.value)}
            placeholder={copy.reviewCityPlaceholder}
            className="w-full min-h-[44px] px-3 rounded-xl border border-[#DFD3BE] dark:border-[#24474B] bg-[#FFFDF9] dark:bg-[#153033] text-base sm:text-sm text-[#222629] dark:text-[#F5EFE6] placeholder:text-[#555E63]/70 dark:placeholder:text-[#B5C7C4]/60 focus:outline-none focus:border-[#134E52] dark:focus:border-[#D4844A]"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {fixedProductId === null && products.length > 0 && (
          <div>
            <label className="block text-xs font-medium text-[#222629] dark:text-[#F5EFE6] mb-1">
              {copy.reviewOutfitLabel}
            </label>
            <select
              value={selectedProductId}
              onChange={(e) => setSelectedProductId(e.target.value)}
              className="w-full min-h-[44px] px-3 rounded-xl border border-[#DFD3BE] dark:border-[#24474B] bg-[#FFFDF9] dark:bg-[#153033] text-base sm:text-sm text-[#222629] dark:text-[#F5EFE6] focus:outline-none focus:border-[#134E52] dark:focus:border-[#D4844A]"
            >
              <option value="">{copy.reviewGeneralOption}</option>
              {products.map((prod) => (
                <option key={prod.id} value={String(prod.id)}>
                  {prod.title}
                </option>
              ))}
            </select>
          </div>
        )}

        <div className={fixedProductId !== null || products.length === 0 ? 'sm:col-span-2' : ''}>
          <label className="block text-xs font-medium text-[#222629] dark:text-[#F5EFE6] mb-1">
            {copy.reviewBookingRefLabel}
          </label>
          <input
            type="text"
            maxLength={20}
            value={bookingRef}
            onChange={(e) => setBookingRef(e.target.value)}
            placeholder={copy.reviewBookingRefPlaceholder}
            className="w-full min-h-[44px] px-3 rounded-xl border border-[#DFD3BE] dark:border-[#24474B] bg-[#FFFDF9] dark:bg-[#153033] text-base sm:text-sm text-[#222629] dark:text-[#F5EFE6] placeholder:text-[#555E63]/70 dark:placeholder:text-[#B5C7C4]/60 focus:outline-none focus:border-[#134E52] dark:focus:border-[#D4844A]"
          />
        </div>
      </div>

      <div>
        <label className="block text-xs font-medium text-[#222629] dark:text-[#F5EFE6] mb-1">
          {copy.reviewTitleLabel}
        </label>
        <input
          type="text"
          maxLength={90}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder={copy.reviewTitlePlaceholder}
          className="w-full min-h-[44px] px-3 rounded-xl border border-[#DFD3BE] dark:border-[#24474B] bg-[#FFFDF9] dark:bg-[#153033] text-base sm:text-sm text-[#222629] dark:text-[#F5EFE6] placeholder:text-[#555E63]/70 dark:placeholder:text-[#B5C7C4]/60 focus:outline-none focus:border-[#134E52] dark:focus:border-[#D4844A]"
        />
      </div>

      <div>
        <label className="block text-xs font-medium text-[#222629] dark:text-[#F5EFE6] mb-1">
          {copy.reviewCommentLabel} *
        </label>
        <textarea
          required
          minLength={5}
          maxLength={500}
          rows={3}
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          placeholder={copy.reviewCommentPlaceholder}
          className="w-full p-3 rounded-xl border border-[#DFD3BE] dark:border-[#24474B] bg-[#FFFDF9] dark:bg-[#153033] text-base sm:text-sm text-[#222629] dark:text-[#F5EFE6] placeholder:text-[#555E63]/70 dark:placeholder:text-[#B5C7C4]/60 focus:outline-none focus:border-[#134E52] dark:focus:border-[#D4844A]"
        />
      </div>

      <div className="flex flex-wrap items-center justify-end gap-2.5 pt-1">
        <button
          type="button"
          onClick={onCancel}
          className="min-h-[44px] px-4 py-2 rounded-xl border border-[#DFD3BE] dark:border-[#24474B] bg-[#FFFDF9] dark:bg-[#153033] text-xs sm:text-sm font-semibold text-[#222629] dark:text-[#F5EFE6] hover:border-[#B86B35] dark:hover:border-[#D4844A] transition-colors"
        >
          {copy.cancelReviewBtn}
        </button>
        <button
          type="submit"
          disabled={submitting}
          className="min-h-[44px] px-5 py-2 rounded-xl bg-[#134E52] hover:bg-[#0E3C3F] dark:bg-[#2A8C92] dark:hover:bg-[#23777C] dark:border dark:border-[#D4844A]/45 text-[#FFFDF9] text-xs sm:text-sm font-semibold disabled:opacity-55 transition-colors inline-flex items-center gap-1.5"
        >
          <Check className="w-4 h-4" />
          <span>
            {submitting ? copy.submittingReview : copy.submitReviewBtn}
          </span>
        </button>
      </div>
    </form>
  );
}

export function VerifiedAuthorLine({
  review,
  lang,
}: {
  review: ProductReview;
  lang: Language;
}) {
  const copy = UI_COPY[lang];
  const dateLabel = new Date(review.createdAt).toLocaleDateString(
    lang === 'te' ? 'te-IN' : 'en-IN',
    { month: 'short', day: 'numeric', year: 'numeric' },
  );

  return (
    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#555E63] dark:text-[#B5C7C4]">
      <span className="font-semibold text-[#222629] dark:text-[#F5EFE6]">
        {review.reviewerName}
      </span>
      {review.reviewerCity && (
        <>
          <span aria-hidden="true">·</span>
          <span>{review.reviewerCity}</span>
        </>
      )}
      {review.verifiedPurchase && (
        <>
          <span aria-hidden="true">·</span>
          <span className="inline-flex items-center gap-1 text-[#1A6356] dark:text-[#7ED6C5] font-medium">
            <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
            <span>{copy.verifiedBuyer}</span>
          </span>
        </>
      )}
      <span aria-hidden="true">·</span>
      <span className="tabular-nums">{dateLabel}</span>
    </div>
  );
}
