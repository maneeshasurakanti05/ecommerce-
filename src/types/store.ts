export type ProductCategory = 'Sarees' | 'Chudidar Sets' | 'Tops';

export type Language = 'en' | 'te';

export interface ProductColorVariant {
  id: string;
  name: string;
  hex: string;
  imageUrl: string;
  stockQuantity: number;
  reservedQuantity?: number;
  availableQuantity?: number;
}

export interface Product {
  id: number;
  title: string;
  category: ProductCategory;
  priceInr: number;
  stockQuantity: number;
  reservedQuantity: number;
  availableQuantity: number;
  description: string;
  mainImageUrl: string | null;
  closeupImageUrls: string[];
  colorVariants?: ProductColorVariant[];
  drapeVideoUrl: string | null;
  isActive: boolean;
  createdAt?: string;
  wishlistCount?: number;
  averageRating?: number;
  reviewCount?: number;
}

export interface ProductReview {
  id: number;
  productId: number | null;
  productTitleSnapshot: string;
  reviewerName: string;
  reviewerCity: string;
  rating: number;
  title: string;
  comment: string;
  verifiedPurchase: boolean;
  isFeatured: boolean;
  createdAt: string;
}

export interface RatingDistributionItem {
  stars: 5 | 4 | 3 | 2 | 1;
  count: number;
}

export interface RatingSummary {
  averageRating: number;
  totalReviews: number;
  distribution: RatingDistributionItem[];
}

export interface DeliveryAreaRule {
  name: string;
  chargeInr: number;
}

export interface PublicSettings {
  ownerName: string;
  ownerPhotoUrl: string;
  shopfrontPhotoUrl: string;
  addressText: string;
  mapLat: string;
  mapLng: string;
  mapUrl: string;
  timingsText: string;
  helplinePhone: string;
  whatsappNumber: string;
  deliveryAreas: DeliveryAreaRule[];
  deliveryAreasText: string;
  deliveryChargesText: string;
  deliveryTimeText: string;
  exchangeRulesText: string;
  privacyNoteText: string;
}

export interface OwnerSettings extends PublicSettings {
  cloudinaryCloudName: string;
  cloudinaryUploadPreset: string;
}

export interface CartItem {
  productId: number;
  quantity: number;
  colorVariantId?: string | null;
  colorName?: string | null;
  colorHex?: string | null;
}

export interface BookingItemSnapshot {
  productId: number;
  titleSnapshot: string;
  colorVariantId?: string | null;
  colorName?: string | null;
  colorHex?: string | null;
  unitPriceInr: number;
  quantity: number;
  alreadyReviewed?: boolean;
}

export interface BookingRecord {
  id?: number;
  bookingRef: string;
  customerName: string;
  customerPhone?: string;
  deliveryMode: 'Store Pickup & Trial' | 'Home Delivery';
  deliveryArea: string;
  deliveryAddress?: string;
  notes?: string;
  subtotalInr: number;
  deliveryChargeInr: number;
  totalAmountInr: number;
  status:
    | 'Pending'
    | 'Confirmed'
    | 'Delivered / Received'
    | 'Completed'
    | 'Cancelled'
    | 'Expired';
  expiresAt: string;
  createdAt: string;
  items: BookingItemSnapshot[];
}

export interface MostWishlistedProductSummary {
  id: number;
  title: string;
  category: ProductCategory;
  wishlistCount: number;
  availableQuantity: number;
}

export interface OwnerStoreSummary {
  todayOrdersCount: number;
  confirmedRevenueInr: number;
  pendingHoldsCount: number;
  mostWishlisted: MostWishlistedProductSummary[];
}
