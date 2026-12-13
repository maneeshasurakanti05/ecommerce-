import { useEffect, useState } from 'react';
import { Heart, Star } from 'lucide-react';
import { CATEGORY_LABELS, UI_COPY } from '../i18n/translations';
import { optimizeCloudinaryImageUrl } from '../lib/cloudinary';
import type { CartItem, Language, Product } from '../types/store';
import { RealPhotoPlaceholder } from './CategoryArtwork';

interface BoutiqueProductCardProps {
  product: Product;
  lang: Language;
  cartItems: CartItem[];
  isWishlisted: boolean;
  isNewArrival: boolean;
  variant?: 'grid' | 'row';
  onSelect: (product: Product, colorVariantId?: string | null) => void;
  onAddToCart: (productId: number, colorVariantId?: string | null) => void;
  onToggleWishlist: (productId: number) => void;
}

export function BoutiqueProductCard({
  product,
  lang,
  cartItems,
  isWishlisted,
  isNewArrival,
  variant = 'grid',
  onSelect,
  onAddToCart,
  onToggleWishlist,
}: BoutiqueProductCardProps) {
  const copy = UI_COPY[lang];
  const categoryLabels = CATEGORY_LABELS[lang];
  const variants = product.colorVariants ?? [];
  const hasVariants = variants.length > 0;

  const [selectedVariantId, setSelectedVariantId] = useState<string | null>(() => {
    if (!hasVariants) return null;
    const firstInStock = variants.find(
      (v) => (v.availableQuantity ?? v.stockQuantity) > 0,
    );
    return (firstInStock ?? variants[0])?.id ?? null;
  });
  const [primaryFailed, setPrimaryFailed] = useState(false);
  const [secondaryFailed, setSecondaryFailed] = useState(false);

  useEffect(() => {
    setPrimaryFailed(false);
    setSecondaryFailed(false);
    if (!hasVariants) {
      setSelectedVariantId(null);
      return;
    }
    setSelectedVariantId((prev) => {
      if (prev && variants.some((v) => v.id === prev)) return prev;
      const firstInStock = variants.find(
        (v) => (v.availableQuantity ?? v.stockQuantity) > 0,
      );
      return (firstInStock ?? variants[0])?.id ?? null;
    });
  }, [product.id, hasVariants, variants]);

  const selectedVariant = hasVariants
    ? variants.find((v) => v.id === selectedVariantId) ?? variants[0] ?? null
    : null;

  const activeAvailable = selectedVariant
    ? (selectedVariant.availableQuantity ?? selectedVariant.stockQuantity)
    : product.availableQuantity;

  const qtyInBag = selectedVariant
    ? cartItems.find(
        (i) => i.productId === product.id && i.colorVariantId === selectedVariant.id,
      )?.quantity ?? 0
    : cartItems.find(
        (i) => i.productId === product.id && !i.colorVariantId,
      )?.quantity ?? 0;

  const canAddMore = activeAvailable - qtyInBag > 0;
  const isOnlyOneLeft = activeAvailable === 1;
  const showNewBadge = activeAvailable > 1 && isNewArrival;

  const displayImageUrl =
    (selectedVariant?.imageUrl?.trim()
      ? selectedVariant.imageUrl.trim()
      : product.mainImageUrl) || null;

  const showHoverSwap =
    !selectedVariant?.imageUrl?.trim() ||
    selectedVariant.imageUrl.trim() === product.mainImageUrl;

  const secondaryImageUrl = showHoverSwap
    ? product.closeupImageUrls?.find(
        (url) => Boolean(url && url !== displayImageUrl),
      ) || null
    : null;
  const hasSecondaryPhoto = Boolean(secondaryImageUrl && !secondaryFailed);

  return (
    <article
      className={`rounded-2xl border border-[#DFD3BE] dark:border-[#24474B] bg-[#FFFDF9] dark:bg-[#153033] overflow-hidden flex flex-col justify-between transition-all duration-150 sm:hover:-translate-y-0.5 hover:border-[#B86B35]/60 dark:hover:border-[#D4844A]/70 ${
        variant === 'row'
          ? 'snap-start shrink-0 w-[62%] sm:w-[44%] md:w-[31%] lg:w-[24%]'
          : ''
      }`}
    >
      <div className="relative">
        {isOnlyOneLeft ? (
          <span className="absolute top-2 left-2 z-10 pointer-events-none px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-md bg-[#B86B35] dark:bg-[#D4844A] border border-[#FFFDF9]/35 dark:border-[#0E2224]/30 text-[10px] sm:text-[11px] font-semibold text-[#FFFDF9] dark:text-[#0E2224] shadow-sm">
            {copy.badgeOnlyOneLeft}
          </span>
        ) : showNewBadge ? (
          <span className="absolute top-2 left-2 z-10 pointer-events-none px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-md bg-[#FFFDF9]/95 dark:bg-[#0E2224]/95 border border-[#B86B35] dark:border-[#D4844A] text-[10px] sm:text-[11px] font-semibold text-[#134E52] dark:text-[#D4844A] shadow-sm">
            {copy.badgeNewArrival}
          </span>
        ) : null}

        <button
          type="button"
          onClick={() => onToggleWishlist(product.id)}
          aria-label={isWishlisted ? copy.savedWishlist : copy.saveWishlist}
          aria-pressed={isWishlisted}
          className="absolute top-2 right-2 z-10 min-h-[44px] min-w-[44px] rounded-full bg-[#FFFDF9]/95 dark:bg-[#0E2224]/90 border border-[#DFD3BE] dark:border-[#D4844A]/60 shadow-sm flex items-center justify-center hover:border-[#B86B35] dark:hover:border-[#D4844A] active:scale-95 transition-transform"
        >
          <Heart
            className={`w-4 h-4 ${
              isWishlisted
                ? 'fill-[#134E52] text-[#134E52] dark:fill-[#D4844A] dark:text-[#D4844A]'
                : 'text-[#134E52] dark:text-[#D4844A]'
            }`}
          />
        </button>

        <button
          type="button"
          onClick={() => onSelect(product, selectedVariant?.id ?? null)}
          className="w-full text-left focus:outline-none group block"
        >
          <div className="relative aspect-[4/5] sm:aspect-[4/3] w-full overflow-hidden border-b border-[#DFD3BE] dark:border-[#24474B] bg-[#EFE8DA] dark:bg-[#0E2224]">
            {displayImageUrl && !primaryFailed ? (
              <>
                <img
                  src={optimizeCloudinaryImageUrl(displayImageUrl, 500)}
                  alt={
                    selectedVariant
                      ? `${product.title} — ${selectedVariant.name}`
                      : product.title
                  }
                  referrerPolicy="no-referrer"
                  onError={() => setPrimaryFailed(true)}
                  className={`w-full h-full object-cover transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none motion-reduce:transform-none ${
                    hasSecondaryPhoto
                      ? 'opacity-100 sm:group-hover:opacity-0'
                      : 'sm:group-hover:scale-105'
                  }`}
                />
                {hasSecondaryPhoto && secondaryImageUrl && (
                  <img
                    src={optimizeCloudinaryImageUrl(secondaryImageUrl, 500)}
                    alt={`${product.title} — ${copy.zariCloseups}`}
                    referrerPolicy="no-referrer"
                    onError={() => setSecondaryFailed(true)}
                    className="absolute inset-0 w-full h-full object-cover opacity-0 transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] sm:group-hover:opacity-100 sm:group-hover:scale-[1.03] motion-reduce:transition-none motion-reduce:transform-none"
                  />
                )}
              </>
            ) : (
              <RealPhotoPlaceholder
                label={copy.realPhotoMissing}
                hint={copy.realPhotoHint}
                compact
              />
            )}
          </div>
        </button>

        <div
          className={
            variant === 'row'
              ? 'p-2.5 sm:p-4 space-y-1 sm:space-y-1.5'
              : 'p-2.5 sm:p-5 space-y-1 sm:space-y-2'
          }
        >
          <div className="hidden sm:flex items-center gap-2 text-xs text-[#555E63] dark:text-[#B5C7C4] truncate">
            <span className="truncate">
              {categoryLabels[product.category].title}
            </span>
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
            onClick={() => onSelect(product, selectedVariant?.id ?? null)}
            className="w-full text-left focus:outline-none group block"
          >
            <h3
              className={`font-display font-semibold text-[#222629] dark:text-[#F5EFE6] leading-snug line-clamp-2 group-hover:text-[#134E52] dark:group-hover:text-[#D4844A] transition-colors ${
                variant === 'row'
                  ? 'text-sm sm:text-lg'
                  : 'text-sm sm:text-xl'
              }`}
            >
              {product.title}
            </h3>
          </button>

          {hasVariants && (
            <div className="pt-0.5 space-y-1">
              <div
                className="flex flex-wrap items-center gap-1.5"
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
                      onClick={() => {
                        setPrimaryFailed(false);
                        setSelectedVariantId(cv.id);
                      }}
                      style={{ backgroundColor: cv.hex }}
                      className={`relative w-5 h-5 sm:w-6 sm:h-6 rounded-full transition-transform active:scale-95 focus:outline-none ${
                        isSelected
                          ? 'ring-2 ring-[#B86B35] dark:ring-[#D4844A] ring-offset-2 ring-offset-[#FFFDF9] dark:ring-offset-[#153033] scale-105'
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
              {selectedVariant && (
                <p className="text-[11px] text-[#555E63] dark:text-[#B5C7C4] truncate">
                  <span className="font-semibold text-[#222629] dark:text-[#F5EFE6]">
                    {selectedVariant.name}
                  </span>
                  <span className="sm:hidden">
                    {' · '}
                    <span
                      className={
                        activeAvailable > 0
                          ? 'text-[#1A6356] dark:text-[#7ED6C5] font-semibold'
                          : 'text-[#A84A28] dark:text-[#F2A388] font-semibold'
                      }
                    >
                      {activeAvailable > 0
                        ? copy.inStockPieces(activeAvailable)
                        : copy.reservedOrOut}
                    </span>
                  </span>
                </p>
              )}
            </div>
          )}

          <div className="flex items-center justify-between gap-2 pt-0.5">
            <p
              className={`font-bold text-[#134E52] dark:text-[#D4844A] tabular-nums ${
                variant === 'row'
                  ? 'text-sm sm:text-base'
                  : 'text-sm sm:text-lg'
              }`}
            >
              ₹{product.priceInr.toLocaleString('en-IN')}
            </p>

            {(product.reviewCount ?? 0) > 0 && (
              <span
                className="inline-flex items-center gap-1 text-[11px] sm:text-xs font-medium text-[#555E63] dark:text-[#B5C7C4] tabular-nums shrink-0"
                aria-label={`${product.averageRating} out of 5 (${product.reviewCount})`}
              >
                <Star className="w-3.5 h-3.5 fill-[#B86B35] text-[#B86B35] dark:fill-[#D4844A] dark:text-[#D4844A]" />
                <span className="font-semibold text-[#222629] dark:text-[#F5EFE6]">
                  {Number(product.averageRating || 0).toFixed(1)}
                </span>
                <span>({product.reviewCount})</span>
              </span>
            )}
          </div>

          {variant === 'grid' && (
            <p className="hidden sm:block text-xs text-[#555E63] dark:text-[#B5C7C4] line-clamp-2">
              {product.description}
            </p>
          )}
        </div>
      </div>

      {variant === 'grid' && (
        <div className="hidden sm:flex px-5 pb-4 pt-1 items-center gap-2">
          <button
            type="button"
            onClick={() => onSelect(product, selectedVariant?.id ?? null)}
            className="min-h-[44px] flex-1 px-3 rounded-xl border border-[#DFD3BE] dark:border-[#D4844A]/45 text-xs font-semibold text-[#222629] dark:text-[#F5EFE6] hover:border-[#B86B35] dark:hover:border-[#D4844A] transition-colors whitespace-nowrap"
          >
            {copy.viewDetails}
          </button>
          {activeAvailable <= 0 ? (
            <button
              type="button"
              onClick={() => onSelect(product, selectedVariant?.id ?? null)}
              className="min-h-[44px] px-3.5 rounded-xl bg-[#1A6356] hover:bg-[#144E44] text-[#FFFDF9] text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
            >
              {lang === 'te' ? 'రీస్టాక్' : 'Restock'}
            </button>
          ) : (
            <button
              type="button"
              disabled={!canAddMore}
              onClick={() => onAddToCart(product.id, selectedVariant?.id ?? null)}
              className="min-h-[44px] px-4 rounded-xl bg-[#134E52] hover:bg-[#0E3C3F] dark:bg-[#2A8C92] dark:hover:bg-[#23777C] dark:border dark:border-[#D4844A]/45 text-[#FFFDF9] text-xs font-semibold disabled:opacity-45 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0"
            >
              {qtyInBag > 0 ? copy.qtyInBag(qtyInBag) : copy.addToBag}
            </button>
          )}
        </div>
      )}
    </article>
  );
}
