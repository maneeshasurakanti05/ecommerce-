import { useState, type FormEvent } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  MessageCircle,
  Minus,
  PackageCheck,
  Plus,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react';
import { UI_COPY } from '../i18n/translations';
import { optimizeCloudinaryImageUrl } from '../lib/cloudinary';
import type {
  BookingRecord,
  CartItem,
  Language,
  Product,
  PublicSettings,
} from '../types/store';
import { RealPhotoPlaceholder } from './CategoryArtwork';

interface CartBookingDrawerProps {
  open: boolean;
  lang: Language;
  cart: CartItem[];
  products: Product[];
  settings: PublicSettings;
  onClose: () => void;
  onUpdateQty: (
    productId: number,
    nextQty: number,
    colorVariantId?: string | null,
  ) => void;
  onRemoveItem: (productId: number, colorVariantId?: string | null) => void;
  onBookingSuccess: (booking: BookingRecord) => void;
  onOpenTrackBookings?: (bookingRef?: string, phone?: string) => void;
}

export function CartBookingDrawer({
  open,
  lang,
  cart,
  products,
  settings,
  onClose,
  onUpdateQty,
  onRemoveItem,
  onBookingSuccess,
  onOpenTrackBookings,
}: CartBookingDrawerProps) {
  const copy = UI_COPY[lang];
  const [receipt, setReceipt] = useState<BookingRecord | null>(null);
  const [receiptPhone, setReceiptPhone] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [showDeliveryOptions, setShowDeliveryOptions] = useState(false);
  const [deliveryMode, setDeliveryMode] = useState<
    'Store Pickup & Trial' | 'Home Delivery'
  >('Store Pickup & Trial');
  const [deliveryArea, setDeliveryArea] = useState('');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  if (!open) return null;

  const productMap = new Map(products.map((p) => [p.id, p]));
  const detailedItems = cart
    .map((item) => {
      const product = productMap.get(item.productId);
      if (!product) return null;
      const variants = product.colorVariants ?? [];
      const matchedVariant = item.colorVariantId
        ? variants.find((v) => v.id === item.colorVariantId)
        : variants[0];
      const colorVariantId =
        variants.length > 0 ? (matchedVariant?.id ?? item.colorVariantId ?? null) : null;
      const colorName =
        variants.length > 0 ? (matchedVariant?.name ?? item.colorName ?? null) : null;
      const colorHex =
        variants.length > 0 ? (matchedVariant?.hex ?? item.colorHex ?? null) : null;
      const displayTitle = colorName
        ? `${product.title} — ${colorName}`
        : product.title;
      const thumbUrl =
        (matchedVariant?.imageUrl?.trim()
          ? matchedVariant.imageUrl.trim()
          : product.mainImageUrl) || null;
      const maxAvailable = matchedVariant
        ? (matchedVariant.availableQuantity ?? matchedVariant.stockQuantity)
        : product.availableQuantity;

      return {
        ...item,
        product,
        colorVariantId,
        colorName,
        colorHex,
        displayTitle,
        thumbUrl,
        maxAvailable,
      };
    })
    .filter((x): x is NonNullable<typeof x> => Boolean(x));

  const clientSubtotal = detailedItems.reduce(
    (sum, item) => sum + item.product.priceInr * item.quantity,
    0,
  );
  const hasStaleStockIssue = detailedItems.some(
    (item) => item.maxAvailable <= 0 || item.quantity > item.maxAvailable,
  );
  const matchedDeliveryAreaRule =
    deliveryMode === 'Home Delivery' && deliveryArea.trim()
      ? settings.deliveryAreas.find(
          (area) =>
            area.name.trim().toLowerCase() === deliveryArea.trim().toLowerCase(),
        )
      : undefined;
  const estimatedDeliveryCharge =
    deliveryMode === 'Home Delivery'
      ? Math.max(0, Number(matchedDeliveryAreaRule?.chargeInr || 0))
      : 0;
  const estimatedGrandTotal = clientSubtotal + estimatedDeliveryCharge;

  const cleanWa = settings.whatsappNumber.replace(/\D/g, '');
  const buildWhatsappHref = (summaryText: string) => {
    if (!cleanWa) {
      return `https://wa.me/?text=${encodeURIComponent(summaryText)}`;
    }
    const waDigits = cleanWa.length === 10 ? `91${cleanWa}` : cleanWa;
    return `https://wa.me/${waDigits}?text=${encodeURIComponent(summaryText)}`;
  };

  const preBookingWhatsappSummary = [
    'Namaste! Booking summary from Chandhamama Sarees & Dresses:',
    ...(customerName.trim() ? [`Name: ${customerName.trim()}`] : []),
    ...(customerPhone.trim() ? [`Phone: ${customerPhone.trim()}`] : []),
    ...detailedItems.map(
      (i) =>
        `• ${i.displayTitle} x ${i.quantity} = ₹${(
          i.product.priceInr * i.quantity
        ).toLocaleString('en-IN')}`,
    ),
    `Items Subtotal: ₹${clientSubtotal.toLocaleString('en-IN')}`,
  ].join('\n');

  const handleClose = () => {
    if (receipt) {
      setReceipt(null);
    }
    setErrorMsg('');
    onClose();
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSubmitting(true);

    try {
      const res = await fetch('/api/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName,
          customerPhone,
          deliveryMode,
          deliveryArea:
            deliveryMode === 'Home Delivery' ? deliveryArea : '',
          deliveryAddress:
            deliveryMode === 'Home Delivery' ? deliveryAddress : '',
          notes,
          items: detailedItems.map((item) => ({
            productId: item.productId,
            colorVariantId: item.colorVariantId,
            quantity: item.quantity,
          })),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Could not complete booking.');
        setSubmitting(false);
        return;
      }

      setReceiptPhone(customerPhone.trim());
      setReceipt(data.booking);
      onBookingSuccess(data.booking);
      setCustomerName('');
      setDeliveryAddress('');
      setNotes('');
      setShowDeliveryOptions(false);
    } catch {
      setErrorMsg('Network error. Please try again or call our helpline.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#0E2224]/55 dark:bg-[#071314]/80 backdrop-blur-[2px]"
      onClick={handleClose}
      role="dialog"
      aria-modal="true"
      aria-label={copy.cartTitle}
    >
      <div
        className="w-full max-w-md h-[100dvh] bg-[#FFFDF9] dark:bg-[#153033] border-l border-[#DFD3BE] dark:border-[#D4844A]/45 flex flex-col shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-4 sm:px-5 py-3.5 sm:py-4 border-b border-[#DFD3BE] dark:border-[#24474B] shrink-0">
          <h2 className="font-display text-xl sm:text-2xl font-semibold text-[#222629] dark:text-[#F5EFE6]">
            {copy.cartTitle}
          </h2>
          <button
            type="button"
            onClick={handleClose}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl hover:bg-[#EFE8DA] dark:hover:bg-[#0E2224] text-[#222629] dark:text-[#F5EFE6]"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto overscroll-contain p-4 sm:p-5 space-y-5">
          {receipt ? (
            <div className="space-y-4">
              <div className="p-4 sm:p-5 rounded-2xl bg-[#EFE8DA] dark:bg-[#0E2224] border border-[#B86B35]/60 dark:border-[#D4844A]/60">
                <div className="flex items-start gap-3">
                  <div className="relative flex items-center justify-center shrink-0">
                    <span
                      aria-hidden="true"
                      className="absolute inset-0 rounded-full bg-[#1A6356]/35 dark:bg-[#7ED6C5]/30 animate-[csdRingPulse_1.6s_ease-out_1]"
                    />
                    <div className="relative w-11 h-11 rounded-full bg-[#1A6356] text-[#FFFDF9] flex items-center justify-center shadow-sm animate-[csdConfirmPop_420ms_cubic-bezier(0.16,1,0.3,1)_both]">
                      <CheckCircle2 className="w-6 h-6" />
                    </div>
                  </div>
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold tracking-wide text-[#1A6356] dark:text-[#7ED6C5]">
                      {copy.confirmedBadgeTag}
                    </p>
                    <p className="font-display text-xl font-semibold text-[#222629] dark:text-[#F5EFE6] leading-snug">
                      {copy.bookingConfirmedTitle}
                    </p>
                  </div>
                </div>
                <p className="mt-4 text-xs text-[#555E63] dark:text-[#B5C7C4]">
                  {copy.bookingRefLabel}
                </p>
                <p className="text-2xl font-bold text-[#134E52] dark:text-[#D4844A] tracking-wide tabular-nums">
                  {receipt.bookingRef}
                </p>
                <p className="mt-2 text-xs text-[#555E63] dark:text-[#B5C7C4]">
                  {copy.holdExpiresLabel}:{' '}
                  <span className="font-medium text-[#222629] dark:text-[#F5EFE6]">
                    {new Date(receipt.expiresAt).toLocaleString('en-IN')}
                  </span>
                </p>
              </div>

              <div className="rounded-xl border border-[#DFD3BE] dark:border-[#24474B] bg-[#F8F4EC] dark:bg-[#0E2224] p-3.5 space-y-2 text-sm text-[#222629] dark:text-[#F5EFE6]">
                {receipt.items.map((item, idx) => (
                  <div
                    key={`${item.productId}-${item.colorVariantId || idx}`}
                    className="flex items-center justify-between gap-3"
                  >
                    <span className="inline-flex items-center gap-1.5 text-[#222629] dark:text-[#F5EFE6] min-w-0">
                      {item.colorHex && (
                        <span
                          aria-hidden="true"
                          style={{ backgroundColor: item.colorHex }}
                          className="w-2.5 h-2.5 rounded-full border border-[#DFD3BE] dark:border-[#24474B] shrink-0"
                        />
                      )}
                      <span className="truncate">
                        {item.titleSnapshot} × {item.quantity}
                      </span>
                    </span>
                    <span className="font-medium tabular-nums shrink-0">
                      ₹{(item.unitPriceInr * item.quantity).toLocaleString('en-IN')}
                    </span>
                  </div>
                ))}
                <div className="pt-2 border-t border-[#DFD3BE] dark:border-[#24474B] flex justify-between text-xs text-[#555E63] dark:text-[#B5C7C4]">
                  <span>{copy.deliveryChargeLabel}</span>
                  <span className="tabular-nums">
                    ₹{receipt.deliveryChargeInr.toLocaleString('en-IN')}
                  </span>
                </div>
                <div className="flex justify-between font-semibold text-base text-[#134E52] dark:text-[#D4844A]">
                  <span>{copy.serverTotalLabel}</span>
                  <span className="tabular-nums">
                    ₹{receipt.totalAmountInr.toLocaleString('en-IN')}
                  </span>
                </div>
              </div>

              {/* Prominent Send Booking Summary on WhatsApp CTA */}
              {(() => {
                const summaryLines = [
                  'Namaste! New booking at Chandhamama Sarees & Dresses:',
                  `Booking Ref: ${receipt.bookingRef}`,
                  `Name: ${receipt.customerName}`,
                  `Mode: ${receipt.deliveryMode}${
                    receipt.deliveryArea ? ` (${receipt.deliveryArea})` : ''
                  }`,
                  ...receipt.items.map(
                    (i) =>
                      `• ${i.titleSnapshot} x ${i.quantity} = ₹${(
                        i.unitPriceInr * i.quantity
                      ).toLocaleString('en-IN')}`,
                  ),
                  `Verified Total: ₹${receipt.totalAmountInr.toLocaleString('en-IN')}`,
                ];
                return (
                  <div className="space-y-2.5">
                    <a
                      href={buildWhatsappHref(summaryLines.join('\n'))}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full min-h-[52px] px-4 rounded-xl bg-[#1A6356] text-[#FFFDF9] font-semibold text-sm sm:text-base flex items-center justify-center gap-2 shadow-sm hover:opacity-95 active:scale-[0.99] transition-all"
                    >
                      <MessageCircle className="w-5 h-5 shrink-0" />
                      <span>{copy.sendBookingWhatsapp}</span>
                    </a>
                    {onOpenTrackBookings && (
                      <button
                        type="button"
                        onClick={() => {
                          const ref = receipt.bookingRef;
                          const phone = receiptPhone;
                          handleClose();
                          onOpenTrackBookings(ref, phone);
                        }}
                        className="w-full min-h-[46px] px-4 rounded-xl border border-[#134E52] dark:border-[#D4844A]/55 bg-[#FFFDF9] dark:bg-[#0E2224] text-[#134E52] dark:text-[#D4844A] font-semibold text-xs sm:text-sm flex items-center justify-center gap-2 hover:bg-[#EFE8DA] dark:hover:bg-[#102629] transition-colors"
                      >
                        <PackageCheck className="w-4 h-4 shrink-0" />
                        <span>{copy.navTrack}</span>
                      </button>
                    )}
                  </div>
                );
              })()}
            </div>
          ) : detailedItems.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12 px-4">
              <div className="w-14 h-14 rounded-full bg-[#EFE8DA] dark:bg-[#0E2224] border border-transparent dark:border-[#D4844A]/45 flex items-center justify-center text-[#134E52] dark:text-[#D4844A] mb-4">
                <ShoppingBag className="w-6 h-6" />
              </div>
              <p className="font-display text-xl font-semibold text-[#222629] dark:text-[#F5EFE6]">
                {copy.cartEmpty}
              </p>
              <p className="text-sm text-[#555E63] dark:text-[#B5C7C4] mt-2 max-w-[28ch]">
                {copy.cartEmptyHint}
              </p>
            </div>
          ) : (
            <>
              {/* Compact Horizontal Item Rows */}
              <div className="space-y-2.5">
                {detailedItems.map((item) => (
                  <div
                    key={`${item.productId}-${item.colorVariantId || 'base'}`}
                    className="flex items-center gap-2.5 p-2.5 rounded-xl border border-[#DFD3BE] dark:border-[#24474B] bg-[#F8F4EC] dark:bg-[#0E2224]"
                  >
                    <div className="w-12 h-14 sm:w-14 sm:h-14 rounded-lg overflow-hidden shrink-0 border border-[#DFD3BE] dark:border-[#24474B] bg-[#EFE8DA] dark:bg-[#102629]">
                      {item.thumbUrl ? (
                        <img
                          src={optimizeCloudinaryImageUrl(item.thumbUrl, 500)}
                          alt={item.displayTitle}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <RealPhotoPlaceholder label="Photo pending" compact />
                      )}
                    </div>

                    <div className="flex-1 min-w-0">
                      <p className="text-xs sm:text-sm font-semibold text-[#222629] dark:text-[#F5EFE6] truncate">
                        {item.displayTitle}
                      </p>
                      {item.colorName && (
                        <p className="mt-0.5 inline-flex items-center gap-1.5 text-[11px] text-[#555E63] dark:text-[#B5C7C4]">
                          {item.colorHex && (
                            <span
                              aria-hidden="true"
                              style={{ backgroundColor: item.colorHex }}
                              className="w-2.5 h-2.5 rounded-full border border-[#DFD3BE] dark:border-[#24474B] shrink-0"
                            />
                          )}
                          <span>{item.colorName}</span>
                        </p>
                      )}
                      <p className="text-xs sm:text-sm font-bold text-[#134E52] dark:text-[#D4844A] tabular-nums mt-0.5">
                        ₹{(item.product.priceInr * item.quantity).toLocaleString('en-IN')}
                      </p>
                      {(item.maxAvailable <= 0 ||
                        item.quantity > item.maxAvailable) && (
                        <div className="mt-1.5 flex flex-wrap items-center gap-2">
                          <span className="text-[11px] font-semibold text-[#A84A28] dark:text-[#F2A388]">
                            {item.maxAvailable <= 0
                              ? copy.reservedOrOut
                              : copy.inStockPieces(item.maxAvailable)}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              item.maxAvailable <= 0
                                ? onRemoveItem(
                                    item.product.id,
                                    item.colorVariantId,
                                  )
                                : onUpdateQty(
                                    item.product.id,
                                    item.maxAvailable,
                                    item.colorVariantId,
                                  )
                            }
                            className="text-[11px] font-semibold text-[#134E52] dark:text-[#D4844A] underline"
                          >
                            {copy.adjustToAvailableBtn(item.maxAvailable)}
                          </button>
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-0.5 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateQty(
                            item.product.id,
                            item.quantity - 1,
                            item.colorVariantId,
                          )
                        }
                        className="min-h-[40px] min-w-[36px] rounded-lg border border-[#DFD3BE] dark:border-[#24474B] bg-[#FFFDF9] dark:bg-[#153033] text-[#222629] dark:text-[#F5EFE6] flex items-center justify-center hover:border-[#B86B35] dark:hover:border-[#D4844A] active:scale-95 transition-transform"
                        aria-label="Decrease quantity"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-6 text-center text-xs sm:text-sm font-semibold text-[#222629] dark:text-[#F5EFE6] tabular-nums">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        disabled={item.quantity >= item.maxAvailable}
                        onClick={() =>
                          onUpdateQty(
                            item.product.id,
                            item.quantity + 1,
                            item.colorVariantId,
                          )
                        }
                        className="min-h-[40px] min-w-[36px] rounded-lg border border-[#DFD3BE] dark:border-[#24474B] bg-[#FFFDF9] dark:bg-[#153033] text-[#222629] dark:text-[#F5EFE6] flex items-center justify-center hover:border-[#B86B35] dark:hover:border-[#D4844A] active:scale-95 transition-transform disabled:opacity-40"
                        aria-label="Increase quantity"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onRemoveItem(item.product.id, item.colorVariantId)
                        }
                        className="min-h-[40px] min-w-[36px] rounded-lg text-[#555E63] dark:text-[#B5C7C4] hover:text-[#134E52] dark:hover:text-[#D4844A] flex items-center justify-center"
                        aria-label="Remove item"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Minimal Reservation Form: Name + Phone Number */}
              <form
                id="booking-form"
                onSubmit={handleSubmit}
                className="pt-3 border-t border-[#DFD3BE] dark:border-[#24474B] space-y-3"
              >
                <div className="flex items-baseline justify-between gap-2">
                  <h3 className="font-display text-lg sm:text-xl font-semibold text-[#222629] dark:text-[#F5EFE6]">
                    {copy.bookingFormTitle}
                  </h3>
                </div>

                {errorMsg && (
                  <div className="p-3 rounded-xl bg-[#A84A28]/10 dark:bg-[#A84A28]/25 border border-[#A84A28]/30 dark:border-[#F2A388]/35 text-xs font-medium text-[#A84A28] dark:text-[#F2A388]">
                    {errorMsg}
                  </div>
                )}

                <div>
                  <label className="block text-xs font-medium text-[#222629] dark:text-[#F5EFE6] mb-1">
                    {copy.fullName}
                  </label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={80}
                    autoComplete="name"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder={copy.fullName}
                    className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#DFD3BE] dark:border-[#24474B] bg-[#FFFDF9] dark:bg-[#0E2224] text-[#222629] dark:text-[#F5EFE6] placeholder:text-[#555E63] dark:placeholder:text-[#B5C7C4]/70 text-base sm:text-sm focus:outline-none focus:border-[#134E52] dark:focus:border-[#D4844A]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#222629] dark:text-[#F5EFE6] mb-1">
                    {copy.phoneLabel}
                  </label>
                  <input
                    type="tel"
                    required
                    inputMode="tel"
                    autoComplete="tel"
                    placeholder="9876543210"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#DFD3BE] dark:border-[#24474B] bg-[#FFFDF9] dark:bg-[#0E2224] text-[#222629] dark:text-[#F5EFE6] placeholder:text-[#555E63] dark:placeholder:text-[#B5C7C4]/70 text-base sm:text-sm tabular-nums focus:outline-none focus:border-[#134E52] dark:focus:border-[#D4844A]"
                  />
                </div>

                {/* Optional Collapsed Delivery/Note Section */}
                <div>
                  <button
                    type="button"
                    onClick={() => setShowDeliveryOptions((v) => !v)}
                    className="min-h-[38px] text-xs font-medium text-[#134E52] dark:text-[#D4844A] inline-flex items-center gap-1 hover:underline"
                  >
                    <span>{copy.optionalDeliveryToggle}</span>
                    <ChevronDown
                      className={`w-3.5 h-3.5 transition-transform ${
                        showDeliveryOptions ? 'rotate-180' : ''
                      }`}
                    />
                  </button>

                  {showDeliveryOptions && (
                    <div className="mt-2.5 p-3 rounded-xl border border-[#DFD3BE] dark:border-[#24474B] bg-[#F8F4EC] dark:bg-[#0E2224] space-y-3">
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => setDeliveryMode('Store Pickup & Trial')}
                          className={`min-h-[40px] px-2.5 py-1.5 rounded-lg border text-xs font-medium transition-colors ${
                            deliveryMode === 'Store Pickup & Trial'
                              ? 'border-[#134E52] dark:border-[#D4844A]/55 bg-[#134E52] dark:bg-[#2A8C92] text-[#FFFDF9]'
                              : 'border-[#DFD3BE] dark:border-[#24474B] bg-[#FFFDF9] dark:bg-[#153033] text-[#222629] dark:text-[#F5EFE6]'
                          }`}
                        >
                          {copy.pickupOption}
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeliveryMode('Home Delivery')}
                          className={`min-h-[40px] px-2.5 py-1.5 rounded-lg border text-xs font-medium transition-colors ${
                            deliveryMode === 'Home Delivery'
                              ? 'border-[#134E52] dark:border-[#D4844A]/55 bg-[#134E52] dark:bg-[#2A8C92] text-[#FFFDF9]'
                              : 'border-[#DFD3BE] dark:border-[#24474B] bg-[#FFFDF9] dark:bg-[#153033] text-[#222629] dark:text-[#F5EFE6]'
                          }`}
                        >
                          {copy.homeDeliveryOption}
                        </button>
                      </div>

                      {deliveryMode === 'Home Delivery' && (
                        <>
                          <div>
                            <label className="block text-xs font-medium text-[#222629] dark:text-[#F5EFE6] mb-1">
                              {copy.deliveryArea}
                            </label>
                            {settings.deliveryAreas.length > 0 ? (
                              <select
                                value={deliveryArea}
                                onChange={(e) => setDeliveryArea(e.target.value)}
                                required
                                className="w-full min-h-[44px] px-3 rounded-xl border border-[#DFD3BE] dark:border-[#24474B] bg-[#FFFDF9] dark:bg-[#153033] text-[#222629] dark:text-[#F5EFE6] text-base sm:text-sm focus:outline-none focus:border-[#134E52] dark:focus:border-[#D4844A]"
                              >
                                <option value="">{copy.selectArea}</option>
                                {settings.deliveryAreas.map((area) => (
                                  <option key={area.name} value={area.name}>
                                    {area.name} (+₹{area.chargeInr})
                                  </option>
                                ))}
                              </select>
                            ) : (
                              <input
                                type="text"
                                value={deliveryArea}
                                onChange={(e) => setDeliveryArea(e.target.value)}
                                placeholder={copy.selectArea}
                                className="w-full min-h-[44px] px-3 rounded-xl border border-[#DFD3BE] dark:border-[#24474B] bg-[#FFFDF9] dark:bg-[#153033] text-[#222629] dark:text-[#F5EFE6] placeholder:text-[#555E63] dark:placeholder:text-[#B5C7C4]/70 text-base sm:text-sm focus:outline-none focus:border-[#134E52] dark:focus:border-[#D4844A]"
                              />
                            )}
                          </div>

                          <div>
                            <label className="block text-xs font-medium text-[#222629] dark:text-[#F5EFE6] mb-1">
                              {copy.deliveryAddress}
                            </label>
                            <textarea
                              required
                              rows={2}
                              value={deliveryAddress}
                              onChange={(e) => setDeliveryAddress(e.target.value)}
                              className="w-full p-2.5 rounded-xl border border-[#DFD3BE] dark:border-[#24474B] bg-[#FFFDF9] dark:bg-[#153033] text-[#222629] dark:text-[#F5EFE6] text-base sm:text-sm focus:outline-none focus:border-[#134E52] dark:focus:border-[#D4844A]"
                            />
                          </div>
                        </>
                      )}

                      <div>
                        <label className="block text-xs font-medium text-[#222629] dark:text-[#F5EFE6] mb-1">
                          {copy.optionalNotes}
                        </label>
                        <input
                          type="text"
                          maxLength={250}
                          value={notes}
                          onChange={(e) => setNotes(e.target.value)}
                          className="w-full min-h-[42px] px-3 rounded-xl border border-[#DFD3BE] dark:border-[#24474B] bg-[#FFFDF9] dark:bg-[#153033] text-[#222629] dark:text-[#F5EFE6] text-base sm:text-sm focus:outline-none focus:border-[#134E52] dark:focus:border-[#D4844A]"
                        />
                      </div>
                    </div>
                  )}
                </div>

                <p className="text-[11px] text-[#555E63] dark:text-[#B5C7C4]">{copy.bookingSubtext}</p>
              </form>
            </>
          )}
        </div>

        {/* Sticky Footer: Subtotal + Delivery Fee Preview + Confirm 24-Hour Reservation + Prominent WhatsApp */}
        {detailedItems.length > 0 && !receipt && (
          <div className="p-4 sm:p-5 pb-[calc(1rem+env(safe-area-inset-bottom))] border-t border-[#DFD3BE] dark:border-[#24474B] bg-[#F8F4EC] dark:bg-[#0E2224] space-y-2.5 shrink-0">
            {hasStaleStockIssue && (
              <p className="p-2.5 rounded-xl bg-[#A84A28]/10 dark:bg-[#A84A28]/25 border border-[#A84A28]/30 dark:border-[#F2A388]/35 text-[11px] font-medium text-[#A84A28] dark:text-[#F2A388]">
                {copy.staleCartNotice}
              </p>
            )}
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-xs sm:text-sm text-[#555E63] dark:text-[#B5C7C4]">
                  {copy.subtotal}
                </span>
                <span className="text-sm sm:text-base font-bold text-[#134E52] dark:text-[#D4844A] tabular-nums">
                  ₹{clientSubtotal.toLocaleString('en-IN')}
                </span>
              </div>
              {deliveryMode === 'Home Delivery' && matchedDeliveryAreaRule && (
                <>
                  <div className="flex items-center justify-between text-xs text-[#555E63] dark:text-[#B5C7C4]">
                    <span>
                      {copy.deliveryChargeLabel} ({matchedDeliveryAreaRule.name})
                    </span>
                    <span className="tabular-nums">
                      ₹{estimatedDeliveryCharge.toLocaleString('en-IN')}
                    </span>
                  </div>
                  <div className="flex items-center justify-between pt-1 border-t border-[#DFD3BE]/70 dark:border-[#24474B]">
                    <span className="text-xs sm:text-sm font-semibold text-[#222629] dark:text-[#F5EFE6]">
                      {copy.estimatedTotalLabel}
                    </span>
                    <span className="text-lg font-bold text-[#134E52] dark:text-[#D4844A] tabular-nums">
                      ₹{estimatedGrandTotal.toLocaleString('en-IN')}
                    </span>
                  </div>
                </>
              )}
            </div>

            <button
              type="submit"
              form="booking-form"
              disabled={submitting || hasStaleStockIssue}
              className="w-full min-h-[50px] rounded-xl bg-[#134E52] hover:bg-[#0E3C3F] dark:bg-[#2A8C92] dark:hover:bg-[#23777C] dark:border dark:border-[#D4844A]/45 text-[#FFFDF9] font-semibold text-sm sm:text-base disabled:opacity-60 active:scale-[0.99] transition-all shadow-sm"
            >
              {submitting ? '...' : copy.confirmBookingBtn}
            </button>

            <a
              href={buildWhatsappHref(preBookingWhatsappSummary)}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full min-h-[46px] px-4 rounded-xl bg-[#1A6356] text-[#FFFDF9] font-semibold text-xs sm:text-sm flex items-center justify-center gap-2 hover:opacity-95 active:scale-[0.99] transition-all"
            >
              <MessageCircle className="w-4 h-4 shrink-0" />
              <span>{copy.sendBookingWhatsapp}</span>
            </a>
          </div>
        )}
      </div>
    </div>
  );
}
