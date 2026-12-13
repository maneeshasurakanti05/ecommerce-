import { useEffect, useState, type FormEvent } from 'react';
import { Clock, Search } from 'lucide-react';
import { UI_COPY } from '../i18n/translations';
import type { BookingRecord, Language } from '../types/store';

interface TrackBookingSectionProps {
  lang: Language;
  prefillRef?: string;
  prefillPhone?: string;
}

export function TrackBookingSection({
  lang,
  prefillRef = '',
  prefillPhone = '',
}: TrackBookingSectionProps) {
  const copy = UI_COPY[lang];
  const [bookingRef, setBookingRef] = useState(prefillRef);
  const [customerPhone, setCustomerPhone] = useState(prefillPhone);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [result, setResult] = useState<BookingRecord | null>(null);

  useEffect(() => {
    if (prefillRef) setBookingRef(prefillRef);
    if (prefillPhone) setCustomerPhone(prefillPhone);
  }, [prefillRef, prefillPhone]);

  const handleTrack = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setResult(null);
    setLoading(true);
    try {
      const res = await fetch('/api/bookings/track', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bookingRef, customerPhone }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Booking not found.');
        setLoading(false);
        return;
      }
      setResult(data.booking);
    } catch {
      setErrorMsg('Unable to connect right now. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const statusTone = (status: BookingRecord['status']) => {
    if (status === 'Confirmed' || status === 'Completed') {
      return 'text-[#1A6356] dark:text-[#7ED6C5] border-[#1A6356]/30 dark:border-[#7ED6C5]/40 bg-[#1A6356]/10 dark:bg-[#7ED6C5]/15';
    }
    if (status === 'Pending') {
      return 'text-[#9A5B13] dark:text-[#F0B982] border-[#9A5B13]/30 dark:border-[#F0B982]/40 bg-[#9A5B13]/10 dark:bg-[#F0B982]/15';
    }
    return 'text-[#A84A28] dark:text-[#F2A388] border-[#A84A28]/30 dark:border-[#F2A388]/35 bg-[#A84A28]/10 dark:bg-[#A84A28]/25';
  };

  return (
    <section
      id="track-booking"
      className="py-12 md:py-16 border-t border-[#DFD3BE] dark:border-[#24474B] bg-[#EFE8DA]/55 dark:bg-[#11282B]"
    >
      <div className="max-w-4xl mx-auto px-4 sm:px-6">
        <div className="max-w-xl">
          <h2 className="font-display text-2xl md:text-3xl font-semibold text-[#222629] dark:text-[#F5EFE6] text-balance">
            {copy.trackTitle}
          </h2>
          <p className="mt-1.5 text-sm md:text-[15px] text-[#555E63] dark:text-[#B5C7C4]">
            {copy.trackSubtitle}
          </p>
        </div>

        <form
          onSubmit={handleTrack}
          className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-3 bg-[#FFFDF9] dark:bg-[#153033] p-4 sm:p-5 rounded-2xl border border-[#DFD3BE] dark:border-[#24474B]"
        >
          <input
            type="text"
            required
            value={bookingRef}
            onChange={(e) => setBookingRef(e.target.value)}
            placeholder={copy.bookingRefPlaceholder}
            aria-label={copy.bookingRefLabel}
            className="min-h-[48px] px-3.5 rounded-xl border border-[#DFD3BE] dark:border-[#24474B] bg-[#F8F4EC] dark:bg-[#0E2224] text-[#222629] dark:text-[#F5EFE6] placeholder:text-[#555E63] dark:placeholder:text-[#B5C7C4]/70 text-base sm:text-sm uppercase focus:outline-none focus:border-[#134E52] dark:focus:border-[#D4844A]"
          />
          <input
            type="tel"
            required
            inputMode="numeric"
            value={customerPhone}
            onChange={(e) => setCustomerPhone(e.target.value)}
            placeholder={copy.phonePlaceholder}
            aria-label={copy.phoneLabel}
            className="min-h-[48px] px-3.5 rounded-xl border border-[#DFD3BE] dark:border-[#24474B] bg-[#F8F4EC] dark:bg-[#0E2224] text-[#222629] dark:text-[#F5EFE6] placeholder:text-[#555E63] dark:placeholder:text-[#B5C7C4]/70 text-base sm:text-sm tabular-nums focus:outline-none focus:border-[#134E52] dark:focus:border-[#D4844A]"
          />
          <button
            type="submit"
            disabled={loading}
            className="min-h-[48px] px-5 rounded-xl bg-[#134E52] hover:bg-[#0E3C3F] dark:bg-[#2A8C92] dark:hover:bg-[#23777C] dark:border dark:border-[#D4844A]/45 text-[#FFFDF9] text-sm font-semibold flex items-center justify-center gap-2 disabled:opacity-60 transition-colors whitespace-nowrap"
          >
            <Search className="w-4 h-4" />
            <span>{loading ? '...' : copy.trackBtn}</span>
          </button>
        </form>

        {errorMsg && (
          <p className="mt-4 text-sm font-medium text-[#A84A28] dark:text-[#F2A388]">
            {errorMsg}
          </p>
        )}

        {result && (
          <div className="mt-5 p-5 rounded-2xl border border-[#DFD3BE] dark:border-[#24474B] bg-[#FFFDF9] dark:bg-[#153033] space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs text-[#555E63] dark:text-[#B5C7C4]">
                  {copy.bookingRefLabel}
                </p>
                <p className="text-lg font-bold text-[#222629] dark:text-[#D4844A] tabular-nums">
                  {result.bookingRef}
                </p>
              </div>
              <div
                className={`px-3 py-1.5 rounded-lg border text-xs font-semibold ${statusTone(
                  result.status,
                )}`}
              >
                {copy.statusLabel}: {result.status}
              </div>
            </div>

            {result.status === 'Pending' && (
              <p className="text-xs text-[#9A5B13] dark:text-[#F0B982] flex items-center gap-1.5">
                <Clock className="w-4 h-4 shrink-0" />
                <span>
                  {copy.holdExpiresLabel}:{' '}
                  {new Date(result.expiresAt).toLocaleString('en-IN')}
                </span>
              </p>
            )}

            <div className="pt-3 border-t border-[#DFD3BE] dark:border-[#24474B] space-y-2 text-sm text-[#222629] dark:text-[#F5EFE6]">
              {result.items.map((item) => (
                <div
                  key={item.productId}
                  className="flex items-center justify-between gap-3"
                >
                  <span>
                    {item.titleSnapshot} × {item.quantity}
                  </span>
                  <span className="tabular-nums font-medium">
                    ₹{(item.unitPriceInr * item.quantity).toLocaleString('en-IN')}
                  </span>
                </div>
              ))}
              <div className="pt-2 border-t border-[#DFD3BE] dark:border-[#24474B] flex justify-between font-semibold text-[#134E52] dark:text-[#D4844A]">
                <span>{copy.serverTotalLabel}</span>
                <span className="tabular-nums">
                  ₹{result.totalAmountInr.toLocaleString('en-IN')}
                </span>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
