import { useEffect, useState, type FormEvent } from 'react';
import {
  Check,
  Clock,
  MessageSquarePlus,
  PackageCheck,
  Search,
  ShieldCheck,
  X,
} from 'lucide-react';
import { UI_COPY } from '../i18n/translations';
import type {
  BookingRecord,
  Language,
  ProductReview,
  RatingSummary,
} from '../types/store';
import { ReviewSubmissionForm } from './ReviewFormAndStars';

interface TrackBookingsModalProps {
  open: boolean;
  lang: Language;
  prefillPhone?: string;
  prefillRef?: string;
  onClose: () => void;
  onReviewCreated: (review: ProductReview, summary: RatingSummary) => void;
}

export function TrackBookingsModal({
  open,
  lang,
  prefillPhone = '',
  prefillRef = '',
  onClose,
  onReviewCreated,
}: TrackBookingsModalProps) {
  const copy = UI_COPY[lang];
  const [customerPhone, setCustomerPhone] = useState(prefillPhone);
  const [bookingRef, setBookingRef] = useState(prefillRef);
  const [verifiedPhone, setVerifiedPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [results, setResults] = useState<BookingRecord[]>([]);
  const [activeReviewTarget, setActiveReviewTarget] = useState<{
    bookingRef: string;
    productId: number;
    productTitle: string;
    customerName: string;
  } | null>(null);
  const [reviewSuccessNotice, setReviewSuccessNotice] = useState('');

  useEffect(() => {
    if (!open) return;
    if (prefillPhone) setCustomerPhone(prefillPhone);
    if (prefillRef) setBookingRef(prefillRef);
  }, [open, prefillPhone, prefillRef]);

  if (!open) return null;

  const handleTrack = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setReviewSuccessNotice('');
    setActiveReviewTarget(null);
    setResults([]);
    setLoading(true);
    try {
      const res = await fetch('/api/bookings/track', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerPhone: customerPhone.trim(),
          bookingRef: bookingRef.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'No matching bookings found.');
        return;
      }
      const list: BookingRecord[] = Array.isArray(data.bookings)
        ? data.bookings
        : data.booking
          ? [data.booking]
          : [];
      setResults(list);
      setVerifiedPhone(customerPhone.trim());
    } catch {
      setErrorMsg('Unable to connect right now. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const statusTone = (status: BookingRecord['status']) => {
    if (status === 'Delivered / Received' || status === 'Completed') {
      return 'text-[#1A6356] dark:text-[#7ED6C5] border-[#1A6356]/35 dark:border-[#7ED6C5]/45 bg-[#1A6356]/10 dark:bg-[#7ED6C5]/15';
    }
    if (status === 'Confirmed') {
      return 'text-[#134E52] dark:text-[#D4844A] border-[#134E52]/35 dark:border-[#D4844A]/45 bg-[#134E52]/10 dark:bg-[#2A8C92]/20';
    }
    if (status === 'Pending') {
      return 'text-[#9A5B13] dark:text-[#F0B982] border-[#9A5B13]/30 dark:border-[#F0B982]/40 bg-[#9A5B13]/10 dark:bg-[#F0B982]/15';
    }
    return 'text-[#A84A28] dark:text-[#F2A388] border-[#A84A28]/30 dark:border-[#F2A388]/35 bg-[#A84A28]/10 dark:bg-[#A84A28]/25';
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-[#0E2224]/60 dark:bg-[#071314]/80 backdrop-blur-[2px] p-0 md:p-6"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={copy.trackTitle}
    >
      <div
        className="w-full md:max-w-2xl max-h-[92dvh] flex flex-col overflow-hidden bg-[#FFFDF9] dark:bg-[#153033] rounded-t-3xl md:rounded-2xl border border-[#DFD3BE] dark:border-[#D4844A]/45 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="shrink-0">
          <div className="md:hidden w-10 h-1.5 bg-[#DFD3BE] dark:bg-[#24474B] rounded-full mx-auto mt-3 mb-1" />
          <div className="flex items-center justify-between px-4 sm:px-6 py-3.5 border-b border-[#DFD3BE] dark:border-[#24474B]">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-[#EFE8DA] dark:bg-[#0E2224] border border-[#B86B35]/40 dark:border-[#D4844A]/45 flex items-center justify-center text-[#134E52] dark:text-[#D4844A] shrink-0">
                <PackageCheck className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <h2 className="font-display text-xl sm:text-2xl font-semibold text-[#222629] dark:text-[#F5EFE6] truncate">
                  {copy.trackTitle}
                </h2>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#222629] dark:text-[#F5EFE6] hover:bg-[#EFE8DA] dark:hover:bg-[#0E2224] transition-colors shrink-0"
              aria-label="Close"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto overscroll-contain p-4 sm:p-6 space-y-5">
          <p className="text-xs sm:text-sm text-[#555E63] dark:text-[#B5C7C4] leading-relaxed">
            {copy.trackPhoneSubtitle}
          </p>

          <form
            onSubmit={handleTrack}
            className="grid grid-cols-1 sm:grid-cols-12 gap-3 p-4 rounded-2xl border border-[#DFD3BE] dark:border-[#24474B] bg-[#F8F4EC] dark:bg-[#0E2224]"
          >
            <div className="sm:col-span-5">
              <label className="block text-[11px] font-medium text-[#555E63] dark:text-[#B5C7C4] mb-1">
                {copy.phoneLabel} *
              </label>
              <input
                type="tel"
                required
                inputMode="tel"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder={copy.phonePlaceholder}
                aria-label={copy.phoneLabel}
                className="w-full min-h-[44px] px-3 rounded-xl border border-[#DFD3BE] dark:border-[#24474B] bg-[#FFFDF9] dark:bg-[#153033] text-[#222629] dark:text-[#F5EFE6] placeholder:text-[#555E63]/70 dark:placeholder:text-[#B5C7C4]/60 text-base sm:text-sm tabular-nums focus:outline-none focus:border-[#134E52] dark:focus:border-[#D4844A]"
              />
            </div>

            <div className="sm:col-span-4">
              <label className="block text-[11px] font-medium text-[#555E63] dark:text-[#B5C7C4] mb-1">
                {copy.bookingRefLabel}
              </label>
              <input
                type="text"
                value={bookingRef}
                onChange={(e) => setBookingRef(e.target.value)}
                placeholder={copy.optionalBookingRefPlaceholder}
                aria-label={copy.bookingRefLabel}
                className="w-full min-h-[44px] px-3 rounded-xl border border-[#DFD3BE] dark:border-[#24474B] bg-[#FFFDF9] dark:bg-[#153033] text-[#222629] dark:text-[#F5EFE6] placeholder:text-[#555E63]/70 dark:placeholder:text-[#B5C7C4]/60 text-base sm:text-sm uppercase focus:outline-none focus:border-[#134E52] dark:focus:border-[#D4844A]"
              />
            </div>

            <div className="sm:col-span-3 flex items-end">
              <button
                type="submit"
                disabled={loading}
                className="w-full min-h-[44px] px-4 rounded-xl bg-[#134E52] hover:bg-[#0E3C3F] dark:bg-[#2A8C92] dark:hover:bg-[#23777C] dark:border dark:border-[#D4844A]/45 text-[#FFFDF9] text-sm font-semibold flex items-center justify-center gap-1.5 disabled:opacity-60 transition-colors whitespace-nowrap"
              >
                <Search className="w-4 h-4 shrink-0" />
                <span>{loading ? '...' : copy.trackBtn}</span>
              </button>
            </div>
          </form>

          {errorMsg && (
            <div className="p-3.5 rounded-xl bg-[#A84A28]/10 dark:bg-[#A84A28]/25 border border-[#A84A28]/30 dark:border-[#F2A388]/35 text-xs sm:text-sm font-medium text-[#A84A28] dark:text-[#F2A388]">
              {errorMsg}
            </div>
          )}

          {reviewSuccessNotice && (
            <div className="p-3.5 rounded-xl bg-[#1A6356]/10 dark:bg-[#7ED6C5]/15 border border-[#1A6356]/30 dark:border-[#7ED6C5]/40 text-xs sm:text-sm font-medium text-[#1A6356] dark:text-[#7ED6C5] flex items-center gap-2">
              <Check className="w-4 h-4 shrink-0" />
              <span>{reviewSuccessNotice}</span>
            </div>
          )}

          {results.length > 0 && (
            <div className="space-y-4">
              {results.map((order) => {
                const isDelivered = order.status === 'Delivered / Received';

                return (
                  <div
                    key={order.bookingRef}
                    className="p-4 sm:p-5 rounded-2xl border border-[#DFD3BE] dark:border-[#24474B] bg-[#F8F4EC] dark:bg-[#0E2224] space-y-3.5"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <p className="text-[11px] text-[#555E63] dark:text-[#B5C7C4]">
                          {copy.bookingRefLabel} ·{' '}
                          {new Date(order.createdAt).toLocaleDateString('en-IN')}
                        </p>
                        <p className="text-lg font-bold text-[#134E52] dark:text-[#D4844A] tabular-nums">
                          {order.bookingRef}
                        </p>
                        <p className="text-xs text-[#555E63] dark:text-[#B5C7C4] mt-0.5">
                          {order.customerName} · {order.deliveryMode}
                        </p>
                      </div>

                      <div
                        className={`px-3 py-1.5 rounded-lg border text-xs font-semibold ${statusTone(
                          order.status,
                        )}`}
                      >
                        {copy.statusLabel}: {order.status}
                      </div>
                    </div>

                    {order.status === 'Pending' && (
                      <p className="text-xs text-[#9A5B13] dark:text-[#F0B982] flex items-center gap-1.5">
                        <Clock className="w-4 h-4 shrink-0" />
                        <span>
                          {copy.holdExpiresLabel}:{' '}
                          {new Date(order.expiresAt).toLocaleString('en-IN')}
                        </span>
                      </p>
                    )}

                    {isDelivered && (
                      <div className="px-3 py-2 rounded-xl bg-[#1A6356]/10 dark:bg-[#7ED6C5]/15 border border-[#1A6356]/25 dark:border-[#7ED6C5]/35 text-xs text-[#1A6356] dark:text-[#7ED6C5] font-medium flex items-center gap-1.5">
                        <ShieldCheck className="w-4 h-4 shrink-0" />
                        <span>{copy.deliveredReviewUnlockedNote}</span>
                      </div>
                    )}

                    <div className="pt-3 border-t border-[#DFD3BE] dark:border-[#24474B] space-y-2.5 text-sm text-[#222629] dark:text-[#F5EFE6]">
                      {order.items.map((item, idx) => {
                        const isReviewingThis =
                          activeReviewTarget?.bookingRef === order.bookingRef &&
                          activeReviewTarget?.productId === item.productId;

                        return (
                          <div
                            key={`${order.bookingRef}-${item.productId}-${item.colorVariantId || idx}`}
                            className="space-y-2.5"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2.5">
                              <div className="flex items-center gap-2 min-w-0 flex-1">
                                {item.colorHex && (
                                  <span
                                    aria-hidden="true"
                                    style={{ backgroundColor: item.colorHex }}
                                    className="w-2.5 h-2.5 rounded-full border border-[#DFD3BE] dark:border-[#24474B] shrink-0"
                                  />
                                )}
                                <span className="truncate font-medium">
                                  {item.titleSnapshot} × {item.quantity}
                                </span>
                              </div>

                              <div className="flex items-center gap-2.5 shrink-0">
                                <span className="tabular-nums font-semibold text-xs sm:text-sm">
                                  ₹
                                  {(
                                    item.unitPriceInr * item.quantity
                                  ).toLocaleString('en-IN')}
                                </span>

                                {isDelivered && (
                                  item.alreadyReviewed ? (
                                    <span className="min-h-[34px] px-2.5 rounded-lg bg-[#1A6356]/12 dark:bg-[#7ED6C5]/15 border border-[#1A6356]/30 dark:border-[#7ED6C5]/40 text-[#1A6356] dark:text-[#7ED6C5] text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap">
                                      <Check className="w-3.5 h-3.5 shrink-0" />
                                      <span>{copy.alreadyReviewedBadge}</span>
                                    </span>
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setReviewSuccessNotice('');
                                        setActiveReviewTarget(
                                          isReviewingThis
                                            ? null
                                            : {
                                                bookingRef: order.bookingRef,
                                                productId: item.productId,
                                                productTitle: item.titleSnapshot,
                                                customerName: order.customerName,
                                              },
                                        );
                                      }}
                                      className="min-h-[36px] px-3 rounded-lg bg-[#134E52] hover:bg-[#0E3C3F] dark:bg-[#2A8C92] dark:hover:bg-[#23777C] dark:border dark:border-[#D4844A]/45 text-[#FFFDF9] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                                    >
                                      <MessageSquarePlus className="w-3.5 h-3.5 shrink-0" />
                                      <span>
                                        {isReviewingThis
                                          ? copy.cancelReviewBtn
                                          : copy.writeReviewBtn}
                                      </span>
                                    </button>
                                  )
                                )}
                              </div>
                            </div>

                            {isDelivered &&
                              !item.alreadyReviewed &&
                              isReviewingThis && (
                                <ReviewSubmissionForm
                                  lang={lang}
                                  bookingRef={order.bookingRef}
                                  customerPhone={verifiedPhone}
                                  productId={item.productId}
                                  productTitle={item.titleSnapshot}
                                  defaultReviewerName={order.customerName}
                                  onCancel={() => setActiveReviewTarget(null)}
                                  onSuccess={(review, summary) => {
                                    setResults((prev) =>
                                      prev.map((b) =>
                                        b.bookingRef !== order.bookingRef
                                          ? b
                                          : {
                                              ...b,
                                              items: b.items.map((it) =>
                                                it.productId === item.productId
                                                  ? { ...it, alreadyReviewed: true }
                                                  : it,
                                              ),
                                            },
                                      ),
                                    );
                                    setActiveReviewTarget(null);
                                    setReviewSuccessNotice(copy.reviewSuccessMsg);
                                    onReviewCreated(review, summary);
                                  }}
                                />
                              )}
                          </div>
                        );
                      })}

                      <div className="pt-2 border-t border-[#DFD3BE] dark:border-[#24474B] flex justify-between font-semibold text-[#134E52] dark:text-[#D4844A]">
                        <span>{copy.serverTotalLabel}</span>
                        <span className="tabular-nums">
                          ₹{order.totalAmountInr.toLocaleString('en-IN')}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
