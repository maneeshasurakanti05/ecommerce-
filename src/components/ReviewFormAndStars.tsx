import { useState, type FormEvent } from 'react';
import { Check, ShieldCheck, Star } from 'lucide-react';
import { UI_COPY } from '../i18n/translations';
import type {
  Language,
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
  bookingRef: string;
  customerPhone: string;
  productId: number;
  productTitle: string;
  defaultReviewerName?: string;
  onSuccess: (review: ProductReview, ratingSummary: RatingSummary) => void;
  onCancel: () => void;
}

export function ReviewSubmissionForm({
  lang,
  bookingRef,
  customerPhone,
  productId,
  productTitle,
  defaultReviewerName = '',
  onSuccess,
  onCancel,
}: ReviewSubmissionFormProps) {
  const copy = UI_COPY[lang];
  const [rating, setRating] = useState<number>(5);
  const [reviewerName, setReviewerName] = useState(defaultReviewerName);
  const [reviewerCity, setReviewerCity] = useState('');
  const [title, setTitle] = useState('');
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSubmitting(true);

    try {
      const res = await fetch('/api/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bookingRef,
          customerPhone,
          productId,
          reviewerName,
          reviewerCity,
          rating,
          title,
          comment,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(
          data.error || 'Could not publish review. Please check fields.',
        );
        return;
      }

      setReviewerCity('');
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
      className="rounded-2xl border border-[#B86B35]/50 dark:border-[#D4844A]/50 bg-[#F8F4EC] dark:bg-[#0E2224] p-4 space-y-3.5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#DFD3BE] dark:border-[#24474B]">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold text-[#1A6356] dark:text-[#7ED6C5] inline-flex items-center gap-1">
            <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
            <span>
              {copy.verifiedBuyer} · {bookingRef}
            </span>
          </p>
          <p className="text-sm font-semibold text-[#222629] dark:text-[#F5EFE6] truncate">
            {productTitle}
          </p>
        </div>

        <div
          className="inline-flex items-center gap-0.5"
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
                className="min-h-[40px] min-w-[36px] px-0.5 rounded-lg flex items-center justify-center hover:bg-[#EFE8DA] dark:hover:bg-[#153033] transition-colors"
              >
                <Star
                  className={`w-5 h-5 transition-transform ${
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
            className="w-full min-h-[42px] px-3 rounded-xl border border-[#DFD3BE] dark:border-[#24474B] bg-[#FFFDF9] dark:bg-[#153033] text-base sm:text-sm text-[#222629] dark:text-[#F5EFE6] placeholder:text-[#555E63]/70 dark:placeholder:text-[#B5C7C4]/60 focus:outline-none focus:border-[#134E52] dark:focus:border-[#D4844A]"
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
            className="w-full min-h-[42px] px-3 rounded-xl border border-[#DFD3BE] dark:border-[#24474B] bg-[#FFFDF9] dark:bg-[#153033] text-base sm:text-sm text-[#222629] dark:text-[#F5EFE6] placeholder:text-[#555E63]/70 dark:placeholder:text-[#B5C7C4]/60 focus:outline-none focus:border-[#134E52] dark:focus:border-[#D4844A]"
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
          className="w-full min-h-[42px] px-3 rounded-xl border border-[#DFD3BE] dark:border-[#24474B] bg-[#FFFDF9] dark:bg-[#153033] text-base sm:text-sm text-[#222629] dark:text-[#F5EFE6] placeholder:text-[#555E63]/70 dark:placeholder:text-[#B5C7C4]/60 focus:outline-none focus:border-[#134E52] dark:focus:border-[#D4844A]"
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

      <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
        <button
          type="button"
          onClick={onCancel}
          className="min-h-[42px] px-4 py-2 rounded-xl border border-[#DFD3BE] dark:border-[#24474B] bg-[#FFFDF9] dark:bg-[#153033] text-xs font-semibold text-[#222629] dark:text-[#F5EFE6] hover:border-[#B86B35] dark:hover:border-[#D4844A] transition-colors"
        >
          {copy.cancelReviewBtn}
        </button>
        <button
          type="submit"
          disabled={submitting}
          className="min-h-[42px] px-4 py-2 rounded-xl bg-[#134E52] hover:bg-[#0E3C3F] dark:bg-[#2A8C92] dark:hover:bg-[#23777C] dark:border dark:border-[#D4844A]/45 text-[#FFFDF9] text-xs font-semibold disabled:opacity-55 transition-colors inline-flex items-center gap-1.5"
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
      {review.verifiedPurchase !== false && (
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
