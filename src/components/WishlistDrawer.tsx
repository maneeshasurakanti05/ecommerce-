import { Heart, ShoppingBag, Trash2, X } from 'lucide-react';
import { CATEGORY_LABELS, UI_COPY } from '../i18n/translations';
import { optimizeCloudinaryImageUrl } from '../lib/cloudinary';
import type { Language, Product } from '../types/store';
import { RealPhotoPlaceholder } from './CategoryArtwork';

interface WishlistDrawerProps {
  open: boolean;
  lang: Language;
  wishlistIds: number[];
  products: Product[];
  onClose: () => void;
  onRemoveWishlist: (productId: number) => void;
  onMoveToBag: (productId: number) => void;
  onSelectProduct: (product: Product) => void;
}

export function WishlistDrawer({
  open,
  lang,
  wishlistIds,
  products,
  onClose,
  onRemoveWishlist,
  onMoveToBag,
  onSelectProduct,
}: WishlistDrawerProps) {
  if (!open) return null;

  const copy = UI_COPY[lang];
  const categoryLabels = CATEGORY_LABELS[lang];
  const productMap = new Map(products.map((p) => [p.id, p]));
  const savedProducts = wishlistIds
    .map((id) => productMap.get(id))
    .filter((p): p is Product => Boolean(p));

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#0E2224]/55 dark:bg-[#071314]/80 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={copy.wishlistTitle}
    >
      <div
        className="w-full max-w-md h-[100dvh] bg-[#FFFDF9] dark:bg-[#153033] border-l border-[#DFD3BE] dark:border-[#D4844A]/45 flex flex-col shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-4 sm:px-5 py-3.5 sm:py-4 border-b border-[#DFD3BE] dark:border-[#24474B] shrink-0">
          <h2 className="font-display text-xl sm:text-2xl font-semibold text-[#222629] dark:text-[#F5EFE6]">
            {copy.wishlistTitle}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl hover:bg-[#EFE8DA] dark:hover:bg-[#0E2224] text-[#222629] dark:text-[#F5EFE6]"
            aria-label="Close Wishlist"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto overscroll-contain p-4 sm:p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))]">
          {savedProducts.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12 px-4">
              <div className="w-14 h-14 rounded-full bg-[#EFE8DA] dark:bg-[#0E2224] border border-transparent dark:border-[#D4844A]/45 flex items-center justify-center text-[#134E52] dark:text-[#D4844A] mb-4">
                <Heart className="w-6 h-6" />
              </div>
              <p className="font-display text-xl font-semibold text-[#222629] dark:text-[#F5EFE6]">
                {copy.wishlistEmpty}
              </p>
              <p className="text-sm text-[#555E63] dark:text-[#B5C7C4] mt-2 max-w-[28ch]">
                {copy.wishlistEmptyHint}
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {savedProducts.map((product) => (
                <div
                  key={product.id}
                  className="p-3.5 rounded-2xl border border-[#DFD3BE] dark:border-[#24474B] bg-[#F8F4EC] dark:bg-[#0E2224] space-y-3"
                >
                  <div className="flex gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onSelectProduct(product);
                      }}
                      className="w-20 h-20 rounded-xl overflow-hidden shrink-0 border border-[#DFD3BE] dark:border-[#24474B] bg-[#EFE8DA] dark:bg-[#102629]"
                    >
                      {product.mainImageUrl || product.colorVariants?.[0]?.imageUrl ? (
                        <img
                          src={optimizeCloudinaryImageUrl(
                            product.mainImageUrl || product.colorVariants?.[0]?.imageUrl,
                            500,
                          )}
                          alt={product.title}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <RealPhotoPlaceholder label="Photo pending" compact />
                      )}
                    </button>

                    <div className="flex-1 min-w-0">
                      <p className="text-xs text-[#555E63] dark:text-[#B5C7C4]">
                        {categoryLabels[product.category].title} ·{' '}
                        <span
                          className={
                            product.availableQuantity > 0
                              ? 'text-[#1A6356] dark:text-[#7ED6C5] font-semibold'
                              : 'text-[#A84A28] dark:text-[#F2A388] font-semibold'
                          }
                        >
                          {product.availableQuantity > 0
                            ? copy.inStockPieces(product.availableQuantity)
                            : copy.reservedOrOut}
                        </span>
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onSelectProduct(product);
                        }}
                        className="text-left text-sm font-semibold text-[#222629] dark:text-[#F5EFE6] hover:text-[#134E52] dark:hover:text-[#D4844A] truncate block w-full mt-0.5"
                      >
                        {product.title}
                      </button>
                      {product.colorVariants && product.colorVariants.length > 0 && (
                        <div className="mt-1 flex items-center gap-1.5">
                          {product.colorVariants.map((cv) => (
                            <span
                              key={cv.id}
                              title={cv.name}
                              style={{ backgroundColor: cv.hex }}
                              className="w-3 h-3 rounded-full border border-[#DFD3BE] dark:border-[#24474B] shrink-0"
                            />
                          ))}
                          <span className="text-[11px] text-[#555E63] dark:text-[#B5C7C4]">
                            {copy.colorShadeCount(product.colorVariants.length)}
                          </span>
                        </div>
                      )}
                      <p className="text-base font-bold text-[#134E52] dark:text-[#D4844A] tabular-nums mt-0.5">
                        ₹{product.priceInr.toLocaleString('en-IN')}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={product.availableQuantity <= 0}
                      onClick={() => onMoveToBag(product.id)}
                      className="flex-1 min-h-[44px] px-3 rounded-xl bg-[#134E52] hover:bg-[#0E3C3F] dark:bg-[#2A8C92] dark:hover:bg-[#23777C] dark:border dark:border-[#D4844A]/45 text-[#FFFDF9] text-xs font-semibold flex items-center justify-center gap-1.5 disabled:opacity-45 disabled:cursor-not-allowed transition-colors"
                    >
                      <ShoppingBag className="w-3.5 h-3.5" />
                      <span>{copy.moveToBag}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onRemoveWishlist(product.id)}
                      className="min-h-[44px] min-w-[44px] rounded-xl border border-[#DFD3BE] dark:border-[#24474B] bg-[#FFFDF9] dark:bg-[#153033] text-[#555E63] dark:text-[#B5C7C4] hover:text-[#134E52] dark:hover:text-[#D4844A] flex items-center justify-center transition-colors"
                      aria-label="Remove from wishlist"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
