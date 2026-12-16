import { useEffect, useRef, useState } from 'react';
import {
  Check,
  Film,
  Heart,
  MessageCircle,
  PackageCheck,
  Ruler,
  Share2,
  ShoppingBag,
  Sparkles,
  X,
} from 'lucide-react';
import { CATEGORY_LABELS, UI_COPY } from '../i18n/translations';
import { optimizeCloudinaryImageUrl } from '../lib/cloudinary';
import type {
  CartItem,
  Language,
  Product,
  ProductReview,
} from '../types/store';
import { RealPhotoPlaceholder } from './CategoryArtwork';
import { StarRatingRow, VerifiedAuthorLine } from './ReviewFormAndStars';
import type { SizeGuideTab } from './SizeGuideModal';

interface ProductDetailSheetProps {
  product: Product | null;
  initialColorVariantId?: string | null;
  lang: Language;
  whatsappNumber: string;
  cartItems: CartItem[];
  isWishlisted: boolean;
  reviews: ProductReview[];
  onClose: () => void;
  onAddToCart: (productId: number, colorVariantId?: string | null) => void;
  onBookNow: (productId: number, colorVariantId?: string | null) => void;
  onToggleWishlist: (productId: number) => void;
  onOpenSizeGuide: (tab: SizeGuideTab) => void;
}

type CarouselSlide =
  | { type: 'image'; url: string; label: string }
  | { type: 'video'; url: string; label: string };

function extractOutfitSpecs(
  product: Product,
  lang: Language,
  copy: (typeof UI_COPY)[Language],
): { label: string; value: string }[] {
  const haystack = `${product.title} ${product.description}`.toLowerCase();
  const isTe = lang === 'te';

  let fabric = '';
  if (haystack.includes('kanchipuram') || haystack.includes('kanjeevaram')) {
    fabric = isTe ? 'కంచిపట్టు సిల్క్' : 'Kanchipuram Silk';
  } else if (haystack.includes('pochampally') || haystack.includes('ikat')) {
    fabric = isTe ? 'పోచంపల్లి ఇక్కత్' : 'Pochampally Ikat';
  } else if (haystack.includes('gadwal')) {
    fabric = isTe ? 'గద్వాల్ సిల్క్' : 'Gadwal Silk';
  } else if (haystack.includes('banarasi')) {
    fabric = isTe ? 'బనారసీ సిల్క్' : 'Banarasi Silk';
  } else if (haystack.includes('chanderi')) {
    fabric = isTe ? 'చందేరి నేత' : 'Chanderi Weave';
  } else if (haystack.includes('organza')) {
    fabric = isTe ? 'ఆర్గాంజా' : 'Organza';
  } else if (haystack.includes('georgette')) {
    fabric = isTe ? 'జార్జెట్' : 'Georgette';
  } else if (haystack.includes('silk') || haystack.includes('pattu')) {
    fabric = isTe ? 'పట్టు సిల్క్' : 'Pure / Art Silk';
  } else if (haystack.includes('cotton')) {
    fabric = isTe ? 'స్వచ్ఛమైన కాటన్' : 'Breathable Cotton';
  } else if (haystack.includes('handloom')) {
    fabric = isTe ? 'చేనేత వస్త్రం' : 'Handloom Weave';
  } else if (product.category === 'Sarees') {
    fabric = isTe ? 'సంప్రదాయ నేత' : 'Traditional Weave';
  } else if (product.category === 'Chudidar Sets') {
    fabric = isTe ? 'డ్రెస్ మెటీరియల్' : 'Soft Dress Material';
  } else {
    fabric = isTe ? 'కంఫర్ట్ కాటన్ / రేయాన్' : 'Breathable Daily Weave';
  }

  let blouseIncluded = '';
  if (product.category === 'Sarees') {
    if (haystack.includes('no blouse') || haystack.includes('without blouse')) {
      blouseIncluded = isTe ? 'లేదు (చీర మాత్రమే)' : 'No (Saree Only)';
    } else if (haystack.includes('contrast blouse')) {
      blouseIncluded = isTe ? 'ఉంది (కాంట్రాస్ట్ బ్లౌజ్)' : 'Yes (Contrast Blouse)';
    } else {
      blouseIncluded = isTe ? 'ఉంది (అన్‌స్టిచ్డ్ బ్లౌజ్ పీస్)' : 'Yes (Unstitched Blouse Piece)';
    }
  } else if (product.category === 'Chudidar Sets') {
    blouseIncluded = isTe ? 'టాప్, బాటమ్ & దుపట్టా సెట్' : '3-Piece Material (Top, Bottom & Dupatta)';
  } else {
    blouseIncluded = isTe ? 'వర్తించదు (రెడీ టాప్)' : 'Not Applicable (Ready-to-Wear Top)';
  }

  let sizeLength = '';
  const meterMatch = product.description.match(/(\d+(?:\.\d+)?)\s*(?:m|meter|mtr)/i);
  if (product.category === 'Sarees') {
    sizeLength = meterMatch
      ? `${meterMatch[1]}m`
      : isTe
        ? '5.5మీ చీర + 0.8మీ బ్లౌజ్'
        : '5.5m Saree + 0.8m Blouse';
  } else if (product.category === 'Chudidar Sets') {
    sizeLength = meterMatch
      ? `${meterMatch[1]}m`
      : isTe
        ? '2.5మీ టాప్ · 2.25మీ బాటమ్ · 2.25మీ దుపట్టా'
        : '2.5m Top · 2.25m Bottom · 2.25m Dupatta';
  } else {
    const sizeMatch = product.description.match(/\b(XS|S|M|L|XL|XXL|3XL)\b(?:\s*[-,/]\s*(XS|S|M|L|XL|XXL|3XL))*/i);
    sizeLength = sizeMatch
      ? sizeMatch[0].toUpperCase()
      : isTe
        ? 'స్టాండర్డ్ బొటిక్ ఫిట్ (వాట్సాప్‌లో అడగండి)'
        : 'Standard Boutique Fit (Confirm size on WhatsApp)';
  }

  let washCare = '';
  if (haystack.includes('dry clean')) {
    washCare = isTe ? 'డ్రై క్లీన్ మాత్రమే' : 'Dry Clean Only';
  } else if (haystack.includes('hand wash') || haystack.includes('machine wash')) {
    washCare = isTe ? 'చల్లటి నీటిలో సున్నితంగా ఉతకండి' : 'Gentle Cold Hand Wash';
  } else if (
    haystack.includes('silk') ||
    haystack.includes('zari') ||
    haystack.includes('pattu') ||
    haystack.includes('banarasi') ||
    haystack.includes('kanchipuram')
  ) {
    washCare = isTe ? 'మొదటిసారి డ్రై క్లీన్ ఉత్తమం' : 'Dry Clean Recommended';
  } else {
    washCare = isTe ? 'సున్నితమైన హ్యాండ్ వాష్' : 'Gentle Hand Wash';
  }

  return [
    { label: copy.specFabric, value: fabric },
    { label: copy.specBlouseIncluded, value: blouseIncluded },
    { label: copy.specSizeLength, value: sizeLength },
    { label: copy.specWashCare, value: washCare },
  ];
}

export function ProductDetailSheet({
  product,
  initialColorVariantId = null,
  lang,
  whatsappNumber,
  cartItems,
  isWishlisted,
  reviews,
  onClose,
  onAddToCart,
  onBookNow,
  onToggleWishlist,
  onOpenSizeGuide,
}: ProductDetailSheetProps) {
  const copy = UI_COPY[lang];
  const carouselRef = useRef<HTMLDivElement | null>(null);
  const reviewsSectionRef = useRef<HTMLElement | null>(null);
  const [activeSlideIndex, setActiveSlideIndex] = useState<number>(0);
  const [selectedVariantId, setSelectedVariantId] = useState<string | null>(null);
  const [shareCopied, setShareCopied] = useState(false);

  useEffect(() => {
    setShareCopied(false);
    if (!product) {
      setSelectedVariantId(null);
      setActiveSlideIndex(0);
      return;
    }

    const variants = product.colorVariants ?? [];
    const resolvedVariant =
      (initialColorVariantId
        ? variants.find((v) => v.id === initialColorVariantId)
        : undefined) ??
      variants.find((v) => (v.availableQuantity ?? v.stockQuantity) > 0) ??
      variants[0] ??
      null;

    setSelectedVariantId(resolvedVariant?.id ?? null);

    let initialSlideIdx = 0;
    if (resolvedVariant?.imageUrl?.trim()) {
      const seen: string[] = [];
      if (product.mainImageUrl) seen.push(product.mainImageUrl);
      for (const cv of variants) {
        const u = cv.imageUrl?.trim();
        if (u && !seen.includes(u)) seen.push(u);
      }
      const foundIdx = seen.indexOf(resolvedVariant.imageUrl.trim());
      if (foundIdx >= 0) initialSlideIdx = foundIdx;
    }

    setActiveSlideIndex(initialSlideIdx);
    requestAnimationFrame(() => {
      const el = carouselRef.current;
      if (el) {
        el.scrollTo({
          left: initialSlideIdx * el.clientWidth,
          behavior: 'auto',
        });
      }
    });
  }, [product?.id, initialColorVariantId, product]);

  if (!product) return null;

  const variants = product.colorVariants ?? [];
  const hasVariants = variants.length > 0;
  const selectedVariant = hasVariants
    ? variants.find((v) => v.id === selectedVariantId) ?? variants[0] ?? null
    : null;

  const activeAvailable = selectedVariant
    ? (selectedVariant.availableQuantity ?? selectedVariant.stockQuantity)
    : product.availableQuantity;

  const cartQty = selectedVariant
    ? cartItems.find(
        (i) => i.productId === product.id && i.colorVariantId === selectedVariant.id,
      )?.quantity ?? 0
    : cartItems.find(
        (i) => i.productId === product.id && !i.colorVariantId,
      )?.quantity ?? 0;

  const defaultSizeTab: SizeGuideTab =
    product.category === 'Chudidar Sets'
      ? 'chudidars'
      : product.category === 'Tops'
        ? 'tops'
        : 'sarees';

  const productReviews = reviews.filter((r) => r.productId === product.id);
  const totalProductReviews = productReviews.length;
  const avgProductRating =
    totalProductReviews > 0
      ? Math.round(
          (productReviews.reduce((sum, r) => sum + r.rating, 0) /
            totalProductReviews) *
            10,
        ) / 10
      : 0;

  const slides: CarouselSlide[] = [];
  const seenImageUrls = new Map<string, number>();
  const variantSlideIndexMap: Record<string, number> = {};

  const addImageSlide = (url: string, label: string): number => {
    const existingIdx = seenImageUrls.get(url);
    if (existingIdx !== undefined) return existingIdx;
    const nextIdx = slides.length;
    slides.push({ type: 'image', url, label });
    seenImageUrls.set(url, nextIdx);
    return nextIdx;
  };

  if (product.mainImageUrl) {
    addImageSlide(product.mainImageUrl, copy.mainPhoto);
  }
  for (const cv of variants) {
    const imgUrl = cv.imageUrl?.trim();
    if (imgUrl) {
      variantSlideIndexMap[cv.id] = addImageSlide(imgUrl, cv.name);
    } else if (product.mainImageUrl) {
      variantSlideIndexMap[cv.id] = 0;
    }
  }
  product.closeupImageUrls.forEach((url, idx) => {
    addImageSlide(url, `${copy.zariCloseups} ${idx + 1}`);
  });
  if (product.drapeVideoUrl) {
    slides.push({
      type: 'video',
      url: product.drapeVideoUrl,
      label: copy.drapeVideo,
    });
  }

  const handleCarouselScroll = () => {
    const el = carouselRef.current;
    if (!el || el.clientWidth <= 0) return;
    const nextIdx = Math.round(el.scrollLeft / el.clientWidth);
    if (nextIdx !== activeSlideIndex && nextIdx >= 0 && nextIdx < slides.length) {
      setActiveSlideIndex(nextIdx);
    }
  };

  const goToSlide = (idx: number) => {
    setActiveSlideIndex(idx);
    const el = carouselRef.current;
    if (!el) return;
    el.scrollTo({
      left: idx * el.clientWidth,
      behavior: 'smooth',
    });
  };

  const handleSelectVariant = (variantId: string) => {
    setSelectedVariantId(variantId);
    const slideIdx = variantSlideIndexMap[variantId];
    if (slideIdx !== undefined) {
      goToSlide(slideIdx);
    }
  };

  const remainingAddable = Math.max(0, activeAvailable - cartQty);
  const categoryTitle = CATEGORY_LABELS[lang][product.category].title;
  const specPills = extractOutfitSpecs(product, lang, copy);

  const cleanWa = whatsappNumber.replace(/\D/g, '');
  const waDigits = cleanWa.length === 10 ? `91${cleanWa}` : cleanWa;
  const targetWaDigits = waDigits || '919441495722';
  const outfitTitleForWa = selectedVariant
    ? `${product.title} — ${selectedVariant.name}`
    : product.title;
  const rawPrimaryImageUrl =
    (selectedVariant?.imageUrl?.trim()
      ? selectedVariant.imageUrl.trim()
      : product.mainImageUrl?.trim()) || '';

  const buildWaUrl = (message: string) =>
    `https://wa.me/${targetWaDigits}?text=${encodeURIComponent(message)}`;

  const formattedPrice = product.priceInr.toLocaleString('en-IN');

  const askMessage = [
    `Hi Chandhamama Sarees & Dresses! I'm interested in this outfit:`,
    `*${outfitTitleForWa}* (${product.category}) – ₹${formattedPrice}`,
    `Is it available?`,
    ...(rawPrimaryImageUrl ? [`Photo:\n${rawPrimaryImageUrl}`] : []),
  ].join('\n');

  const restockMessage = [
    `Hi Chandhamama Sarees & Dresses! Could you let me know when this outfit will be restocked?`,
    `*${outfitTitleForWa}* (${product.category}) – ₹${formattedPrice}`,
    ...(rawPrimaryImageUrl ? [`Photo:\n${rawPrimaryImageUrl}`] : []),
  ].join('\n');

  const askWaHref = buildWaUrl(askMessage);
  const restockWaHref = buildWaUrl(restockMessage);

  const handleShareOutfit = async () => {
    const shareText = `${outfitTitleForWa} — ₹${product.priceInr.toLocaleString('en-IN')} at Chandhamama Sarees & Dresses`;
    const shareUrl = typeof window !== 'undefined' ? window.location.href : '';
    try {
      if (typeof navigator !== 'undefined' && navigator.share) {
        await navigator.share({
          title: outfitTitleForWa,
          text: shareText,
          url: shareUrl,
        });
        return;
      }
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(`${shareText}\n${shareUrl}`.trim());
        setShareCopied(true);
        window.setTimeout(() => setShareCopied(false), 2200);
      }
    } catch {
      // User dismissed native share sheet
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-[#0E2224]/55 dark:bg-[#071314]/80 backdrop-blur-[2px] p-0 md:p-6"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={product.title}
    >
      <div
        className="w-full md:max-w-3xl max-h-[92dvh] flex flex-col overflow-hidden bg-[#FFFDF9] dark:bg-[#153033] rounded-t-3xl md:rounded-2xl border border-[#DFD3BE] dark:border-[#D4844A]/45 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="shrink-0">
          <div className="md:hidden w-10 h-1.5 bg-[#DFD3BE] dark:bg-[#24474B] rounded-full mx-auto mt-3 mb-1" />

          <div className="flex items-center justify-between px-4 sm:px-5 py-2.5 sm:py-3 border-b border-[#DFD3BE] dark:border-[#24474B]">
            <div className="flex items-center gap-2 text-xs text-[#555E63] dark:text-[#B5C7C4] min-w-0">
              <span className="truncate">{categoryTitle}</span>
              <span aria-hidden="true">·</span>
              <span
                className={`truncate ${
                  activeAvailable > 0
                    ? 'text-[#1A6356] dark:text-[#7ED6C5] font-semibold'
                    : 'text-[#A84A28] dark:text-[#F2A388] font-semibold'
                }`}
              >
                {activeAvailable > 0
                  ? copy.inStockPieces(activeAvailable)
                  : copy.reservedOrOut}
              </span>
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

        <div className="flex-1 overflow-y-auto overscroll-contain p-4 sm:p-5 md:p-6 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
          {/* Swipeable Horizontal Photo & Drape Video Carousel with Page Dots */}
          <div className="space-y-2.5">
            <div className="relative">
              <div
                ref={carouselRef}
                onScroll={handleCarouselScroll}
                className="flex overflow-x-auto snap-x snap-mandatory no-scrollbar rounded-2xl border border-[#DFD3BE] dark:border-[#24474B] bg-[#EFE8DA] dark:bg-[#0E2224]"
              >
                {slides.length > 0 ? (
                  slides.map((slide, idx) => (
                    <div
                      key={`${slide.url}-${idx}`}
                      className="w-full shrink-0 snap-center aspect-[4/5] sm:aspect-[4/3] bg-[#EFE8DA] dark:bg-[#0E2224]"
                    >
                      {slide.type === 'video' ? (
                        <video
                          src={slide.url}
                          controls
                          playsInline
                          muted
                          preload="metadata"
                          className="w-full h-full object-cover bg-black"
                        />
                      ) : (
                        <img
                          src={optimizeCloudinaryImageUrl(slide.url, 1200)}
                          alt={`${product.title} — ${slide.label}`}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      )}
                    </div>
                  ))
                ) : (
                  <div className="w-full shrink-0 aspect-[4/5] sm:aspect-[4/3]">
                    <RealPhotoPlaceholder
                      label={copy.realPhotoMissing}
                      hint={copy.realPhotoHint}
                    />
                  </div>
                )}
              </div>

              {slides.length > 1 && (
                <div className="absolute bottom-2.5 right-2.5 px-2.5 py-1 rounded-full bg-[#0E2224]/85 dark:bg-[#0E2224]/90 dark:border dark:border-[#D4844A]/45 text-[#FFFDF9] text-[11px] font-semibold tabular-nums pointer-events-none">
                  {copy.photoCountLabel(activeSlideIndex + 1, slides.length)}
                </div>
              )}
            </div>

            {/* Page Dots */}
            {slides.length > 1 && (
              <div
                className="flex items-center justify-center gap-1.5 pt-0.5"
                role="tablist"
                aria-label="Outfit media slides"
              >
                {slides.map((slide, idx) => (
                  <button
                    key={`${slide.url}-dot-${idx}`}
                    type="button"
                    role="tab"
                    aria-selected={activeSlideIndex === idx}
                    aria-label={slide.label}
                    onClick={() => goToSlide(idx)}
                    className={`h-2 rounded-full transition-all ${
                      activeSlideIndex === idx
                        ? 'w-6 bg-[#134E52] dark:bg-[#2A8C92]'
                        : 'w-2 bg-[#DFD3BE] dark:bg-[#24474B] hover:bg-[#B86B35] dark:hover:bg-[#D4844A]/70'
                    }`}
                  />
                ))}
              </div>
            )}

            {/* Direct Slide Jump Chips */}
            {slides.length > 1 && (
              <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
                {slides.map((slide, idx) => (
                  <button
                    key={`${slide.url}-chip-${idx}`}
                    type="button"
                    onClick={() => goToSlide(idx)}
                    className={`min-h-[38px] px-3 py-1 rounded-lg text-xs font-medium border flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                      activeSlideIndex === idx
                        ? 'bg-[#134E52] dark:bg-[#2A8C92] text-[#FFFDF9] border-[#134E52] dark:border-[#D4844A]/55'
                        : 'bg-[#F8F4EC] dark:bg-[#0E2224] text-[#222629] dark:text-[#F5EFE6] border-[#DFD3BE] dark:border-[#24474B] hover:border-[#B86B35] dark:hover:border-[#D4844A]'
                    }`}
                  >
                    {slide.type === 'video' && <Film className="w-3.5 h-3.5" />}
                    <span>{slide.label}</span>
                  </button>
                ))}
              </div>
            )}

            {!product.drapeVideoUrl && (
              <p className="text-[11px] text-[#555E63] dark:text-[#B5C7C4]">{copy.noVideoNote}</p>
            )}
          </div>

          {/* Info, Scannable Fabric/Blouse/Care Pills & Booking Actions */}
          <div className="flex flex-col justify-between space-y-4 sm:space-y-5">
            <div className="space-y-3">
              <div>
                <h2 className="font-display text-2xl md:text-3xl font-semibold text-[#222629] dark:text-[#F5EFE6] leading-snug text-balance">
                  {product.title}
                </h2>
                <div className="mt-1 flex flex-wrap items-center justify-between gap-2">
                  <p className="text-2xl font-semibold text-[#134E52] dark:text-[#D4844A] tabular-nums">
                    ₹{product.priceInr.toLocaleString('en-IN')}
                  </p>
                  {totalProductReviews > 0 && (
                    <button
                      type="button"
                      onClick={() =>
                        reviewsSectionRef.current?.scrollIntoView({
                          behavior: 'smooth',
                        })
                      }
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-[#555E63] dark:text-[#B5C7C4] hover:text-[#134E52] dark:hover:text-[#D4844A] transition-colors"
                    >
                      <StarRatingRow rating={avgProductRating} size="xs" />
                      <span className="font-semibold text-[#222629] dark:text-[#F5EFE6] tabular-nums">
                        {avgProductRating.toFixed(1)}
                      </span>
                      <span className="tabular-nums">
                        ({totalProductReviews})
                      </span>
                    </button>
                  )}
                </div>
              </div>

              {/* Clickable Color Swatches */}
              {hasVariants && (
                <div className="rounded-xl border border-[#DFD3BE] dark:border-[#24474B] bg-[#F8F4EC] dark:bg-[#0E2224] p-3.5 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs font-medium text-[#555E63] dark:text-[#B5C7C4]">
                      {copy.colorLabel}:{' '}
                      <span className="font-semibold text-[#222629] dark:text-[#F5EFE6]">
                        {selectedVariant?.name}
                      </span>
                    </p>
                    <span
                      className={`text-xs font-semibold ${
                        activeAvailable > 0
                          ? 'text-[#1A6356] dark:text-[#7ED6C5]'
                          : 'text-[#A84A28] dark:text-[#F2A388]'
                      }`}
                    >
                      {activeAvailable > 0
                        ? copy.inStockPieces(activeAvailable)
                        : copy.reservedOrOut}
                    </span>
                  </div>

                  <div
                    className="flex flex-wrap items-center gap-2.5"
                    role="radiogroup"
                    aria-label={copy.colorLabel}
                  >
                    {variants.map((cv) => {
                      const isSelected = selectedVariant?.id === cv.id;
                      const cvAvailable = cv.availableQuantity ?? cv.stockQuantity;
                      return (
                        <button
                          key={cv.id}
                          type="button"
                          role="radio"
                          aria-checked={isSelected}
                          aria-label={`${cv.name} (${
                            cvAvailable > 0
                              ? copy.inStockPieces(cvAvailable)
                              : copy.reservedOrOut
                          })`}
                          title={`${cv.name} · ${
                            cvAvailable > 0
                              ? copy.inStockPieces(cvAvailable)
                              : copy.reservedOrOut
                          }`}
                          onClick={() => handleSelectVariant(cv.id)}
                          style={{ backgroundColor: cv.hex }}
                          className={`relative w-8 h-8 rounded-full transition-transform active:scale-95 focus:outline-none ${
                            isSelected
                              ? 'ring-2 ring-[#B86B35] dark:ring-[#D4844A] ring-offset-2 ring-offset-[#F8F4EC] dark:ring-offset-[#0E2224] scale-105'
                              : 'ring-1 ring-[#DFD3BE] dark:ring-[#24474B] hover:scale-105'
                          } ${cvAvailable <= 0 ? 'opacity-45' : ''}`}
                        >
                          {cvAvailable <= 0 && (
                            <span
                              aria-hidden="true"
                              className="absolute inset-0 flex items-center justify-center"
                            >
                              <span className="w-full h-[1.5px] bg-[#FFFDF9] rotate-45 shadow-sm" />
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Clean 4-Field Outfit Specification Block */}
              <div className="rounded-xl border border-[#DFD3BE] dark:border-[#24474B] bg-[#F8F4EC] dark:bg-[#0E2224] p-3.5 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[11px] font-semibold tracking-wide text-[#555E63] dark:text-[#D4844A] flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-[#B86B35] dark:text-[#D4844A] shrink-0" />
                    <span>{copy.specHeading}</span>
                  </p>
                  <button
                    type="button"
                    onClick={() => onOpenSizeGuide(defaultSizeTab)}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#134E52] dark:text-[#D4844A] hover:underline whitespace-nowrap shrink-0 min-h-[28px] px-1.5 rounded-md hover:bg-[#EFE8DA] dark:hover:bg-[#153033] transition-colors"
                  >
                    <Ruler className="w-3.5 h-3.5 shrink-0" />
                    <span>{copy.sizeGuideBtn}</span>
                  </button>
                </div>
                <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2.5 text-xs">
                  {specPills.map((spec) => (
                    <div key={spec.label} className="space-y-0.5">
                      <dt className="text-[#555E63] dark:text-[#B5C7C4]">{spec.label}</dt>
                      <dd className="font-semibold text-[#222629] dark:text-[#F5EFE6] leading-snug">
                        {spec.value}
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>

              <div className="pt-2 border-t border-[#DFD3BE] dark:border-[#24474B]">
                <p className="text-sm md:text-[15px] text-[#222629] dark:text-[#F5EFE6]/95 leading-relaxed whitespace-pre-line">
                  {product.description || '—'}
                </p>
              </div>
            </div>

            <div className="space-y-2.5 pt-1">
              {cartQty > 0 && (
                <p className="text-xs font-medium text-[#1A6356] dark:text-[#7ED6C5] flex items-center gap-1.5">
                  <Check className="w-4 h-4" />
                  <span>{copy.qtyInBag(cartQty)}</span>
                </p>
              )}

              {/* Desktop Actions */}
              <div className="hidden md:block space-y-2.5">
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    disabled={remainingAddable <= 0}
                    onClick={() =>
                      onAddToCart(product.id, selectedVariant?.id ?? null)
                    }
                    className="min-h-[48px] px-4 py-2.5 rounded-xl border border-[#134E52] dark:border-[#D4844A]/60 text-[#134E52] dark:text-[#D4844A] font-semibold text-sm flex items-center justify-center gap-2 hover:bg-[#EFE8DA] dark:hover:bg-[#0E2224] disabled:opacity-45 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
                  >
                    <ShoppingBag className="w-4 h-4" />
                    <span>{copy.addToBag}</span>
                  </button>

                  <button
                    type="button"
                    disabled={activeAvailable <= 0}
                    onClick={() =>
                      onBookNow(product.id, selectedVariant?.id ?? null)
                    }
                    className="min-h-[48px] px-4 py-2.5 rounded-xl bg-[#134E52] hover:bg-[#0E3C3F] dark:bg-[#2A8C92] dark:hover:bg-[#23777C] dark:border dark:border-[#D4844A]/45 text-[#FFFDF9] font-semibold text-sm flex items-center justify-center gap-2 disabled:opacity-45 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
                  >
                    <PackageCheck className="w-4 h-4 shrink-0" />
                    <span>{lang === 'te' ? 'ఆర్డర్ చేయండి' : 'Order'}</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => onToggleWishlist(product.id)}
                  aria-pressed={isWishlisted}
                  className={`min-h-[44px] w-full px-4 py-2 rounded-xl border text-sm font-semibold flex items-center justify-center gap-2 transition-colors ${
                    isWishlisted
                      ? 'border-[#134E52] dark:border-[#D4844A] bg-[#EFE8DA] dark:bg-[#0E2224] text-[#134E52] dark:text-[#D4844A]'
                      : 'border-[#DFD3BE] dark:border-[#24474B] bg-[#FFFDF9] dark:bg-[#0E2224] text-[#222629] dark:text-[#F5EFE6] hover:border-[#B86B35] dark:hover:border-[#D4844A]'
                  }`}
                >
                  <Heart
                    className={`w-4 h-4 ${
                      isWishlisted
                        ? 'fill-[#134E52] dark:fill-[#D4844A] text-[#134E52] dark:text-[#D4844A]'
                        : 'text-[#134E52] dark:text-[#D4844A]'
                    }`}
                  />
                  <span>{isWishlisted ? copy.savedWishlist : copy.saveWishlist}</span>
                </button>
              </div>

              {activeAvailable <= 0 ? (
                <div className="p-3 rounded-xl bg-[#EFE8DA] dark:bg-[#0E2224] border border-[#B86B35]/55 dark:border-[#D4844A]/55 space-y-2.5">
                  <p className="text-xs text-[#222629] dark:text-[#F5EFE6] leading-relaxed">
                    {copy.soldOutRestockHint}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <a
                      href={restockWaHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 min-h-[46px] px-4 py-2.5 rounded-xl bg-[#1A6356] hover:bg-[#144E44] text-[#FFFDF9] text-sm font-semibold flex items-center justify-center gap-2 shadow-sm transition-colors whitespace-nowrap"
                    >
                      <MessageCircle className="w-4 h-4 shrink-0" />
                      <span>{copy.requestRestockWhatsapp}</span>
                    </a>
                    <button
                      type="button"
                      onClick={() => void handleShareOutfit()}
                      className="min-h-[46px] px-3.5 rounded-xl border border-[#DFD3BE] dark:border-[#24474B] bg-[#FFFDF9] dark:bg-[#153033] text-[#222629] dark:text-[#F5EFE6] text-xs font-semibold inline-flex items-center justify-center gap-1.5 hover:border-[#B86B35] dark:hover:border-[#D4844A] transition-colors shrink-0"
                    >
                      {shareCopied ? (
                        <Check className="w-4 h-4 text-[#1A6356] dark:text-[#7ED6C5]" />
                      ) : (
                        <Share2 className="w-4 h-4 text-[#134E52] dark:text-[#D4844A]" />
                      )}
                      <span>{shareCopied ? copy.shareCopied : copy.shareOutfit}</span>
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  {/* Mobile quick Book Now inside body */}
                  <button
                    type="button"
                    onClick={() =>
                      onBookNow(product.id, selectedVariant?.id ?? null)
                    }
                    className="md:hidden min-h-[44px] w-full px-4 py-2 rounded-xl border border-[#134E52]/40 dark:border-[#D4844A]/55 bg-[#EFE8DA]/80 dark:bg-[#0E2224] text-[#134E52] dark:text-[#D4844A] text-sm font-semibold flex items-center justify-center transition-colors"
                  >
                    {copy.bookNow}
                  </button>

                  <div className="flex items-center gap-2">
                    <a
                      href={askWaHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 min-h-[44px] px-3.5 py-2 rounded-xl border border-[#DFD3BE] dark:border-[#24474B] bg-[#F8F4EC] dark:bg-[#0E2224] text-[#222629] dark:text-[#F5EFE6] text-xs sm:text-sm font-medium flex items-center justify-center gap-2 hover:border-[#B86B35] dark:hover:border-[#D4844A] transition-colors"
                    >
                      <MessageCircle className="w-4 h-4 text-[#1A6356] dark:text-[#7ED6C5] shrink-0" />
                      <span className="truncate">{copy.askAboutOutfitWhatsapp}</span>
                    </a>
                    <button
                      type="button"
                      onClick={() => void handleShareOutfit()}
                      aria-label={copy.shareOutfit}
                      className="min-h-[44px] px-3.5 rounded-xl border border-[#DFD3BE] dark:border-[#24474B] bg-[#F8F4EC] dark:bg-[#0E2224] text-[#222629] dark:text-[#F5EFE6] text-xs sm:text-sm font-medium inline-flex items-center justify-center gap-1.5 hover:border-[#B86B35] dark:hover:border-[#D4844A] transition-colors shrink-0"
                    >
                      {shareCopied ? (
                        <Check className="w-4 h-4 text-[#1A6356] dark:text-[#7ED6C5]" />
                      ) : (
                        <Share2 className="w-4 h-4 text-[#134E52] dark:text-[#D4844A]" />
                      )}
                      <span>{shareCopied ? copy.shareCopied : copy.shareOutfit}</span>
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
          </div>

          {/* Product Verified Customer Reviews & Ratings Section (Read-Only on PDP) */}
          <section
            ref={reviewsSectionRef}
            id="pdp-reviews"
            className="pt-5 border-t border-[#DFD3BE] dark:border-[#24474B] space-y-4"
          >
            <div className="space-y-1">
              <h3 className="font-display text-xl font-semibold text-[#134E52] dark:text-[#D4844A]">
                {copy.customerReviewsHeading}
              </h3>
              {totalProductReviews > 0 ? (
                <div className="flex flex-wrap items-center gap-2 text-xs text-[#555E63] dark:text-[#B5C7C4]">
                  <StarRatingRow rating={avgProductRating} size="sm" />
                  <span className="font-semibold text-[#222629] dark:text-[#F5EFE6] tabular-nums">
                    {avgProductRating.toFixed(1)} {copy.ratingOutOfFive}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">
                    {copy.basedOnReviews(totalProductReviews)}
                  </span>
                </div>
              ) : (
                <p className="text-xs text-[#555E63] dark:text-[#B5C7C4]">
                  {copy.noProductReviewsTitle}
                </p>
              )}
            </div>

            {totalProductReviews === 0 ? (
              <div className="p-4 rounded-xl bg-[#F8F4EC] dark:bg-[#0E2224] border border-[#DFD3BE] dark:border-[#24474B] text-xs text-[#555E63] dark:text-[#B5C7C4]">
                {copy.noProductReviewsHint}
              </div>
            ) : (
              <div className="space-y-3">
                {productReviews.map((review) => (
                  <article
                    key={review.id}
                    className="p-4 rounded-xl bg-[#F8F4EC] dark:bg-[#0E2224] border border-[#DFD3BE] dark:border-[#24474B] space-y-2"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <StarRatingRow rating={review.rating} size="xs" />
                      <VerifiedAuthorLine review={review} lang={lang} />
                    </div>
                    {review.title && (
                      <h4 className="font-display text-base font-semibold text-[#222629] dark:text-[#F5EFE6] leading-snug">
                        {review.title}
                      </h4>
                    )}
                    <p className="text-xs sm:text-sm text-[#222629]/90 dark:text-[#F5EFE6]/90 leading-relaxed">
                      {review.comment}
                    </p>
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Sticky Bottom Bar with Wishlist & Add to Bag */}
        <div className="md:hidden shrink-0 px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] border-t border-[#DFD3BE] dark:border-[#24474B] bg-[#F8F4EC] dark:bg-[#0E2224] flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => onToggleWishlist(product.id)}
            aria-label={isWishlisted ? copy.savedWishlist : copy.saveWishlist}
            aria-pressed={isWishlisted}
            className={`min-h-[48px] px-4 rounded-xl border flex items-center justify-center gap-2 text-xs sm:text-sm font-semibold shrink-0 transition-colors active:scale-[0.98] ${
              isWishlisted
                ? 'border-[#134E52] dark:border-[#D4844A] bg-[#FFFDF9] dark:bg-[#153033] text-[#134E52] dark:text-[#D4844A]'
                : 'border-[#DFD3BE] dark:border-[#24474B] bg-[#FFFDF9] dark:bg-[#153033] text-[#222629] dark:text-[#F5EFE6]'
            }`}
          >
            <Heart
              className={`w-4 h-4 shrink-0 ${
                isWishlisted
                  ? 'fill-[#134E52] dark:fill-[#D4844A] text-[#134E52] dark:text-[#D4844A]'
                  : 'text-[#134E52] dark:text-[#D4844A]'
              }`}
            />
            <span>{isWishlisted ? copy.savedWishlist : copy.wishlist}</span>
          </button>

          {activeAvailable <= 0 ? (
            <a
              href={restockWaHref}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[48px] flex-1 px-4 rounded-xl bg-[#1A6356] hover:bg-[#144E44] text-[#FFFDF9] font-semibold text-xs sm:text-sm flex items-center justify-center gap-2 active:scale-[0.98] transition-all whitespace-nowrap"
            >
              <MessageCircle className="w-4 h-4 shrink-0" />
              <span>{copy.requestRestockWhatsapp}</span>
            </a>
          ) : (
            <button
              type="button"
              disabled={remainingAddable <= 0}
              onClick={() => onAddToCart(product.id, selectedVariant?.id ?? null)}
              className="min-h-[48px] flex-1 px-4 rounded-xl bg-[#134E52] hover:bg-[#0E3C3F] dark:bg-[#2A8C92] dark:hover:bg-[#23777C] dark:border dark:border-[#D4844A]/45 text-[#FFFDF9] font-semibold text-sm flex items-center justify-center gap-2 disabled:opacity-45 disabled:cursor-not-allowed active:scale-[0.98] transition-all whitespace-nowrap"
            >
              <ShoppingBag className="w-4 h-4 shrink-0" />
              <span>
                {remainingAddable <= 0
                  ? copy.reservedOrOut
                  : cartQty > 0
                    ? `${copy.addToBag} (${cartQty})`
                    : copy.addToBag}
              </span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
