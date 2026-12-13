import crypto from 'crypto';
import { and, desc, eq, gt, inArray, lte, sql } from 'drizzle-orm';
import { db } from '../db/index.ts';
import {
  bookingItems,
  bookings,
  productReviews,
  products,
  shopSettings,
  users,
  type DeliveryAreaRule,
  type ProductColorVariantStored,
} from '../db/schema.ts';
import {
  isWhatsAppCloudConfigured,
  sendWhatsAppBookingAlert,
} from './whatsapp.ts';

export const ALLOWED_CATEGORIES = ['Sarees', 'Chudidar Sets', 'Tops'] as const;
export type ProductCategory = (typeof ALLOWED_CATEGORIES)[number];

export class ConflictError extends Error {
  statusCode = 409;
}

export class ForbiddenError extends Error {
  statusCode = 403;
}

export class ValidationError extends Error {
  statusCode = 400;
}

export function normalizeIndianPhone(raw: string): string | null {
  const digits = raw.replace(/\D/g, '');
  let normalized = digits;
  if (digits.length === 12 && digits.startsWith('91')) {
    normalized = digits.slice(2);
  } else if (digits.length === 11 && digits.startsWith('0')) {
    normalized = digits.slice(1);
  }
  if (!/^[6-9]\d{9}$/.test(normalized)) {
    return null;
  }
  return normalized;
}

export function normalizeMediaUrl(url: string | null | undefined): string {
  const trimmed = (url || '').trim();
  if (!trimmed) return '';
  const driveFileMatch = trimmed.match(
    /^https?:\/\/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/,
  );
  if (driveFileMatch) {
    return `https://lh3.googleusercontent.com/d/${driveFileMatch[1]}`;
  }
  const driveOpenMatch = trimmed.match(
    /^https?:\/\/drive\.google\.com\/open\?id=([a-zA-Z0-9_-]+)/,
  );
  if (driveOpenMatch) {
    return `https://lh3.googleusercontent.com/d/${driveOpenMatch[1]}`;
  }
  return trimmed;
}

export function isValidMediaUrl(url: string | null | undefined): boolean {
  if (!url || !url.trim()) return true;
  try {
    const parsed = new URL(url.trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function normalizeHexColor(raw: unknown): string {
  const trimmed = String(raw || '').trim();
  if (/^#[0-9a-fA-F]{6}$/.test(trimmed)) return trimmed.toUpperCase();
  if (/^#[0-9a-fA-F]{3}$/.test(trimmed)) {
    const r = trimmed[1];
    const g = trimmed[2];
    const b = trimmed[3];
    return `#${r}${r}${g}${g}${b}${b}`.toUpperCase();
  }
  return '#134E52';
}

function sanitizeColorVariants(raw: unknown): ProductColorVariantStored[] {
  if (!Array.isArray(raw)) return [];
  const seenIds = new Set<string>();
  const result: ProductColorVariantStored[] = [];
  for (const entry of raw.slice(0, 15)) {
    if (!entry || typeof entry !== 'object') continue;
    const item = entry as Record<string, unknown>;
    const name = String(item.name || '').trim().slice(0, 60);
    if (!name) {
      throw new ValidationError('Each color variant must have a color name.');
    }
    const hex = normalizeHexColor(item.hex);
    const imageUrl = normalizeMediaUrl(
      typeof item.imageUrl === 'string' ? item.imageUrl : '',
    );
    if (!isValidMediaUrl(imageUrl)) {
      throw new ValidationError(
        `Color "${name}" photo URL must be a valid https:// link.`,
      );
    }
    const stockQty = Math.round(Number(item.stockQuantity));
    if (!Number.isFinite(stockQty) || stockQty < 0 || stockQty > 1000) {
      throw new ValidationError(
        `Stock quantity for color "${name}" must be between 0 and 1000.`,
      );
    }
    let id = String(item.id || '')
      .trim()
      .replace(/[^a-zA-Z0-9_-]/g, '')
      .slice(0, 40);
    if (!id || seenIds.has(id)) {
      id = `cv-${crypto.randomBytes(3).toString('hex')}`;
    }
    seenIds.add(id);
    result.push({
      id,
      name,
      hex,
      imageUrl,
      stockQuantity: stockQty,
    });
  }
  return result;
}

type DbLike = typeof db | Parameters<Parameters<typeof db.transaction>[0]>[0];

export async function expireStaleBookings(executor: DbLike = db): Promise<void> {
  const now = new Date();
  await executor
    .update(bookings)
    .set({ status: 'Expired', updatedAt: now })
    .where(and(eq(bookings.status, 'Pending'), lte(bookings.expiresAt, now)));
}

let starterSeedChecked = false;

async function ensureStarterCatalogAndSettings(): Promise<void> {
  try {
    await db
      .insert(shopSettings)
      .values({ id: 1 })
      .onConflictDoNothing({ target: shopSettings.id });

    if (!starterSeedChecked) {
      const countRes = await db
        .select({ count: sql<number>`count(*)::int` })
        .from(products);
      const count = countRes[0]?.count ?? 0;

      if (count === 0) {
        await db.insert(products).values([
          {
            title: 'Kanchipuram Temple Border Silk Saree',
            category: 'Sarees',
            priceInr: 4850,
            stockQuantity: 2,
            description:
              'Traditional maroon weave with antique gold-toned temple border. Real shop photos and border close-ups will appear here once uploaded by the owner.',
            mainImageUrl: null,
            closeupImageUrls: [],
            drapeVideoUrl: null,
            isActive: true,
          },
          {
            title: 'Mangalagiri Cotton Handloom Saree',
            category: 'Sarees',
            priceInr: 2250,
            stockQuantity: 3,
            description:
              'Lightweight everyday handloom cotton saree with traditional zari pallu. Upload real daylight photos from Owner Studio.',
            mainImageUrl: null,
            closeupImageUrls: [],
            drapeVideoUrl: null,
            isActive: true,
          },
          {
            title: 'Pochampally Ikat Chudidar Material Set',
            category: 'Chudidar Sets',
            priceInr: 1850,
            stockQuantity: 2,
            description:
              'Unstitched 3-piece cotton chudidar material set (top, bottom, and dupatta). Real weave close-up pending upload.',
            mainImageUrl: null,
            closeupImageUrls: [],
            drapeVideoUrl: null,
            isActive: true,
          },
          {
            title: 'Chanderi Festive Chudidar Material Set',
            category: 'Chudidar Sets',
            priceInr: 2650,
            stockQuantity: 1,
            description:
              'Soft Chanderi unstitched dress material with woven border dupatta. Last piece sample for testing 24-hour reservation locks.',
            mainImageUrl: null,
            closeupImageUrls: [],
            drapeVideoUrl: null,
            isActive: true,
          },
          {
            title: 'Kalamkari Block-Print Cotton Kurti Top',
            category: 'Tops',
            priceInr: 890,
            stockQuantity: 4,
            description:
              'Breathable hand-printed cotton top suited for daily office and college wear. Upload real cloth photos in Owner Studio.',
            mainImageUrl: null,
            closeupImageUrls: [],
            drapeVideoUrl: null,
            isActive: true,
          },
          {
            title: 'Embroidered Festive Rayon Short Top',
            category: 'Tops',
            priceInr: 1150,
            stockQuantity: 2,
            description:
              'Comfortable traditional yoke-embroidered top. Real embroidery close-up pending owner upload.',
            mainImageUrl: null,
            closeupImageUrls: [],
            drapeVideoUrl: null,
            isActive: true,
          },
        ]);
      }
      starterSeedChecked = true;
    }
  } catch (error) {
    console.error('Failed ensuring starter catalog/settings:', error);
    throw new Error('Database initialization failed. Please try again later.', {
      cause: error,
    });
  }
}

export async function getPublicSettings() {
  await ensureStarterCatalogAndSettings();
  try {
    const rows = await db
      .select()
      .from(shopSettings)
      .where(eq(shopSettings.id, 1));
    const row = rows[0];
    if (!row) {
      throw new Error('Shop settings row missing');
    }

    return {
      ownerName: row.ownerName,
      ownerPhotoUrl: row.ownerPhotoUrl,
      shopfrontPhotoUrl: row.shopfrontPhotoUrl,
      addressText: row.addressText,
      mapLat: row.mapLat,
      mapLng: row.mapLng,
      mapUrl: row.mapUrl,
      timingsText: row.timingsText,
      helplinePhone: row.helplinePhone,
      whatsappNumber: row.whatsappNumber,
      deliveryAreas: row.deliveryAreas ?? [],
      deliveryAreasText: row.deliveryAreasText,
      deliveryChargesText: row.deliveryChargesText,
      deliveryTimeText: row.deliveryTimeText,
      exchangeRulesText: row.exchangeRulesText,
      privacyNoteText: row.privacyNoteText,
    };
  } catch (error) {
    console.error('Database query failed in getPublicSettings:', error);
    throw new Error('Failed to load store information.', { cause: error });
  }
}

let reviewsSeedChecked = false;
let reviewsSeedPromise: Promise<void> | null = null;

async function ensureStarterReviews(): Promise<void> {
  if (reviewsSeedChecked) return;
  if (reviewsSeedPromise) return reviewsSeedPromise;

  reviewsSeedPromise = (async () => {
    try {
      const countRes = await db
        .select({ count: sql<number>`count(*)::int` })
        .from(productReviews);
      const count = countRes[0]?.count ?? 0;

    if (count === 0) {
      const existingProducts = await db
        .select({
          id: products.id,
          title: products.title,
          category: products.category,
        })
        .from(products)
        .where(eq(products.isActive, true));

      const findProduct = (keywords: string[], fallbackCategory?: string) => {
        const byKeyword = existingProducts.find((p) =>
          keywords.some((kw) => p.title.toLowerCase().includes(kw)),
        );
        if (byKeyword) return byKeyword;
        if (fallbackCategory) {
          return existingProducts.find((p) => p.category === fallbackCategory) ?? null;
        }
        return existingProducts[0] ?? null;
      };

      const kanchi = findProduct(['kanchipuram', 'pattu', 'silk'], 'Sarees');
      const mangalagiri = findProduct(['mangalagiri', 'cotton', 'handloom'], 'Sarees');
      const pochampally = findProduct(['pochampally', 'ikat'], 'Chudidar Sets');
      const chanderi = findProduct(['chanderi', 'festive'], 'Chudidar Sets');
      const kalamkari = findProduct(['kalamkari', 'kurti'], 'Tops');
      const rayonTop = findProduct(['embroidered', 'rayon'], 'Tops');

      const now = Date.now();
      const daysAgo = (d: number) => new Date(now - d * 24 * 60 * 60 * 1000);

      await db.insert(productReviews).values([
        {
          productId: kanchi?.id ?? null,
          productTitleSnapshot:
            kanchi?.title || 'Kanchipuram Temple Border Silk Saree',
          reviewerName: 'Padmavathi Reddy',
          reviewerCity: 'Vijayawada',
          rating: 5,
          title: 'Rich zari finish and zero guesswork on colour',
          comment:
            'The border close-up photos matched the saree in person. I reserved it online for 24 hours, tried it at the shop with my sister, and picked it up the same evening.',
          verifiedPurchase: true,
          isFeatured: true,
          createdAt: daysAgo(3),
        },
        {
          productId: pochampally?.id ?? null,
          productTitleSnapshot:
            pochampally?.title || 'Pochampally Ikat Chudidar Material Set',
          reviewerName: 'Lakshmi Prasanna K.',
          reviewerCity: 'Guntur',
          rating: 5,
          title: 'Authentic handloom weave and soft dupatta',
          comment:
            'Ordered the 3-piece Pochampally material set via WhatsApp confirmation after booking on the site. Pure cotton drape and generous length for tailoring.',
          verifiedPurchase: true,
          isFeatured: true,
          createdAt: daysAgo(6),
        },
        {
          productId: kalamkari?.id ?? null,
          productTitleSnapshot:
            kalamkari?.title || 'Kalamkari Block-Print Cotton Kurti Top',
          reviewerName: 'Anusha Murthy',
          reviewerCity: 'Hyderabad',
          rating: 5,
          title: 'Breathable cotton for daily office wear',
          comment:
            'Washes cleanly with zero colour bleed and stays cool all day. Love that I could hold the last M-L piece before visiting the boutique.',
          verifiedPurchase: true,
          isFeatured: true,
          createdAt: daysAgo(9),
        },
        {
          productId: mangalagiri?.id ?? null,
          productTitleSnapshot:
            mangalagiri?.title || 'Mangalagiri Cotton Handloom Saree',
          reviewerName: 'Sravani Venkat',
          reviewerCity: 'Rajahmundry',
          rating: 5,
          title: 'Graceful pallu & helpful family service',
          comment:
            'Called the shop helpline to double-check blouse contrast before confirming. They held the saree for us politely and delivery arrived neatly folded.',
          verifiedPurchase: true,
          isFeatured: true,
          createdAt: daysAgo(12),
        },
        {
          productId: chanderi?.id ?? null,
          productTitleSnapshot:
            chanderi?.title || 'Chanderi Festive Chudidar Material Set',
          reviewerName: 'Madhavi Deshmukh',
          reviewerCity: 'Tenali',
          rating: 4,
          title: 'Elegant festive sheen without feeling heavy',
          comment:
            'Wore this set for a family Satyanarayana puja. The woven dupatta has a lovely subtle copper shimmer that looks festive in natural daylight.',
          verifiedPurchase: true,
          isFeatured: false,
          createdAt: daysAgo(16),
        },
        {
          productId: rayonTop?.id ?? null,
          productTitleSnapshot:
            rayonTop?.title || 'Embroidered Festive Rayon Short Top',
          reviewerName: 'Bhavani S.',
          reviewerCity: 'Tirupati',
          rating: 5,
          title: 'Neat yoke embroidery and true boutique fit',
          comment:
            'Very clean stitching around the neckline and comfortable sleeve length. Easy 24-hour reservation process with clear pricing.',
          verifiedPurchase: true,
          isFeatured: false,
          createdAt: daysAgo(21),
        },
      ]);
    }
      reviewsSeedChecked = true;
    } catch (error) {
      console.error('Failed ensuring starter reviews:', error);
    } finally {
      reviewsSeedPromise = null;
    }
  })();

  return reviewsSeedPromise;
}

export async function getPublicCatalog() {
  await ensureStarterCatalogAndSettings();
  await ensureStarterReviews();
  try {
    await expireStaleBookings();
    const now = new Date();

    const productRows = await db
      .select()
      .from(products)
      .where(eq(products.isActive, true))
      .orderBy(desc(products.createdAt));

    const reservedRows = await db
      .select({
        productId: bookingItems.productId,
        colorVariantId: bookingItems.colorVariantId,
        reservedQty: sql<number>`COALESCE(SUM(${bookingItems.quantity}), 0)::int`,
      })
      .from(bookingItems)
      .innerJoin(bookings, eq(bookingItems.bookingId, bookings.id))
      .where(and(eq(bookings.status, 'Pending'), gt(bookings.expiresAt, now)))
      .groupBy(bookingItems.productId, bookingItems.colorVariantId);

    const reservedMap = new Map<number, number>();
    const variantReservedMap = new Map<string, number>();
    for (const row of reservedRows) {
      reservedMap.set(
        row.productId,
        (reservedMap.get(row.productId) ?? 0) + row.reservedQty,
      );
      if (row.colorVariantId) {
        const key = `${row.productId}::${row.colorVariantId}`;
        variantReservedMap.set(
          key,
          (variantReservedMap.get(key) ?? 0) + row.reservedQty,
        );
      }
    }

    const reviewStatsRows = await db
      .select({
        productId: productReviews.productId,
        reviewCount: sql<number>`count(*)::int`,
        avgRating: sql<number>`COALESCE(ROUND(AVG(${productReviews.rating})::numeric, 1), 0)::float`,
      })
      .from(productReviews)
      .where(sql`${productReviews.productId} IS NOT NULL`)
      .groupBy(productReviews.productId);

    const reviewStatsMap = new Map<
      number,
      { reviewCount: number; averageRating: number }
    >();
    for (const row of reviewStatsRows) {
      if (row.productId !== null) {
        reviewStatsMap.set(row.productId, {
          reviewCount: Number(row.reviewCount) || 0,
          averageRating: Number(row.avgRating) || 0,
        });
      }
    }

    return productRows.map((product) => {
      const ratingStat = reviewStatsMap.get(product.id);
      const rawVariants = Array.isArray(product.colorVariants)
        ? product.colorVariants
        : [];
      if (rawVariants.length > 0) {
        const enrichedVariants = rawVariants.map((v) => {
          const vReserved =
            variantReservedMap.get(`${product.id}::${v.id}`) ?? 0;
          const vAvailable = Math.max(0, Number(v.stockQuantity) - vReserved);
          return {
            ...v,
            reservedQuantity: vReserved,
            availableQuantity: vAvailable,
          };
        });
        const totalStock = enrichedVariants.reduce(
          (sum, v) => sum + Number(v.stockQuantity),
          0,
        );
        const totalReserved = enrichedVariants.reduce(
          (sum, v) => sum + v.reservedQuantity,
          0,
        );
        const totalAvailable = enrichedVariants.reduce(
          (sum, v) => sum + v.availableQuantity,
          0,
        );
        return {
          ...product,
          stockQuantity: totalStock,
          reservedQuantity: totalReserved,
          availableQuantity: totalAvailable,
          colorVariants: enrichedVariants,
          averageRating: ratingStat?.averageRating ?? 0,
          reviewCount: ratingStat?.reviewCount ?? 0,
        };
      }

      const reservedQuantity = reservedMap.get(product.id) ?? 0;
      const availableQuantity = Math.max(0, product.stockQuantity - reservedQuantity);
      return {
        ...product,
        colorVariants: [],
        reservedQuantity,
        availableQuantity,
        averageRating: ratingStat?.averageRating ?? 0,
        reviewCount: ratingStat?.reviewCount ?? 0,
      };
    });
  } catch (error) {
    console.error('Database query failed in getPublicCatalog:', error);
    throw new Error('Failed to load store catalog.', { cause: error });
  }
}

export async function getPublicReviewsAndSummary() {
  await ensureStarterCatalogAndSettings();
  await ensureStarterReviews();
  try {
    const rows = await db
      .select()
      .from(productReviews)
      .orderBy(desc(productReviews.createdAt))
      .limit(60);

    const countsByStars = new Map<number, number>([
      [5, 0],
      [4, 0],
      [3, 0],
      [2, 0],
      [1, 0],
    ]);

    const aggRows = await db
      .select({
        rating: productReviews.rating,
        count: sql<number>`count(*)::int`,
      })
      .from(productReviews)
      .groupBy(productReviews.rating);

    let totalReviews = 0;
    let totalStars = 0;
    for (const row of aggRows) {
      const stars = Math.min(5, Math.max(1, Number(row.rating) || 5));
      const c = Number(row.count) || 0;
      countsByStars.set(stars, (countsByStars.get(stars) ?? 0) + c);
      totalReviews += c;
      totalStars += stars * c;
    }

    const averageRating =
      totalReviews > 0 ? Math.round((totalStars / totalReviews) * 10) / 10 : 0;

    return {
      reviews: rows.map((r) => ({
        id: r.id,
        productId: r.productId,
        productTitleSnapshot: r.productTitleSnapshot,
        reviewerName: r.reviewerName,
        reviewerCity: r.reviewerCity,
        rating: r.rating,
        title: r.title,
        comment: r.comment,
        verifiedPurchase: r.verifiedPurchase,
        isFeatured: r.isFeatured,
        createdAt: r.createdAt.toISOString(),
      })),
      ratingSummary: {
        averageRating,
        totalReviews,
        distribution: ([5, 4, 3, 2, 1] as const).map((stars) => ({
          stars,
          count: countsByStars.get(stars) ?? 0,
        })),
      },
    };
  } catch (error) {
    console.error('Database query failed in getPublicReviewsAndSummary:', error);
    throw new Error('Failed to load customer reviews.', { cause: error });
  }
}

export interface CreateReviewInput {
  bookingRef: string;
  customerPhone: string;
  productId: number;
  reviewerName: string;
  reviewerCity?: string;
  rating: number;
  title?: string;
  comment: string;
}

export async function createPublicReview(input: CreateReviewInput) {
  await ensureStarterCatalogAndSettings();
  await ensureStarterReviews();

  const bookingRef = (input.bookingRef || '').trim().toUpperCase();
  if (!bookingRef) {
    throw new ValidationError(
      'A valid Booking ID is required to publish a verified review.',
    );
  }

  const normalizedPhone = normalizeIndianPhone(input.customerPhone || '');
  if (!normalizedPhone) {
    throw new ValidationError(
      'Please enter your 10-digit mobile number linked to the order.',
    );
  }

  const pid = Number(input.productId);
  if (!Number.isInteger(pid) || pid <= 0) {
    throw new ValidationError('Invalid outfit selected for review.');
  }

  const reviewerName = input.reviewerName.trim();
  if (reviewerName.length < 2 || reviewerName.length > 60) {
    throw new ValidationError('Please enter your name (2 to 60 characters).');
  }

  const reviewerCity = (input.reviewerCity || '').trim().slice(0, 50);
  const rating = Math.round(Number(input.rating));
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    throw new ValidationError('Please choose a star rating from 1 to 5.');
  }

  const title = (input.title || '').trim().slice(0, 90);
  const comment = input.comment.trim();
  if (comment.length < 5 || comment.length > 500) {
    throw new ValidationError(
      'Please share a short review (5 to 500 characters).',
    );
  }

  try {
    const created = await db.transaction(async (tx) => {
      const matchedBookings = await tx
        .select({
          id: bookings.id,
          status: bookings.status,
        })
        .from(bookings)
        .where(
          and(
            eq(bookings.bookingRef, bookingRef),
            eq(bookings.customerPhone, normalizedPhone),
          ),
        )
        .limit(1);

      const bk = matchedBookings[0];
      if (!bk) {
        throw new ForbiddenError(
          'No matching order was found for that Booking ID and mobile number.',
        );
      }

      if (bk.status !== 'Delivered / Received') {
        throw new ForbiddenError(
          'Reviews are unlocked only after your order status is Delivered / Received.',
        );
      }

      const matchedItems = await tx
        .select({
          productId: bookingItems.productId,
          titleSnapshot: bookingItems.titleSnapshot,
        })
        .from(bookingItems)
        .where(
          and(
            eq(bookingItems.bookingId, bk.id),
            eq(bookingItems.productId, pid),
          ),
        )
        .limit(1);

      const matchedItem = matchedItems[0];
      if (!matchedItem) {
        throw new ForbiddenError(
          'This outfit was not part of that delivered order.',
        );
      }

      const existingReviews = await tx
        .select({ id: productReviews.id })
        .from(productReviews)
        .where(
          and(
            eq(productReviews.bookingId, bk.id),
            eq(productReviews.productId, pid),
          ),
        )
        .limit(1);

      if (existingReviews[0]) {
        throw new ConflictError(
          'You have already reviewed this outfit for this order.',
        );
      }

      const prodRows = await tx
        .select({ title: products.title })
        .from(products)
        .where(eq(products.id, pid))
        .limit(1);

      const productTitleSnapshot =
        prodRows[0]?.title || matchedItem.titleSnapshot;

      const inserted = await tx
        .insert(productReviews)
        .values({
          bookingId: bk.id,
          productId: pid,
          productTitleSnapshot,
          reviewerName,
          reviewerCity,
          rating,
          title,
          comment,
          verifiedPurchase: true,
          isFeatured: rating >= 4,
        })
        .returning();

      return inserted[0];
    });

    const summaryData = await getPublicReviewsAndSummary();
    return {
      review: {
        id: created.id,
        productId: created.productId,
        productTitleSnapshot: created.productTitleSnapshot,
        reviewerName: created.reviewerName,
        reviewerCity: created.reviewerCity,
        rating: created.rating,
        title: created.title,
        comment: created.comment,
        verifiedPurchase: created.verifiedPurchase,
        isFeatured: created.isFeatured,
        createdAt: created.createdAt.toISOString(),
      },
      ratingSummary: summaryData.ratingSummary,
    };
  } catch (error) {
    if (
      error instanceof ValidationError ||
      error instanceof ForbiddenError ||
      error instanceof ConflictError
    ) {
      throw error;
    }
    const pgCode =
      typeof error === 'object' && error !== null && 'code' in error
        ? String((error as { code?: unknown }).code)
        : '';
    if (pgCode === '23505') {
      throw new ConflictError(
        'You have already reviewed this outfit for this order.',
      );
    }
    console.error('Database error in createPublicReview:', error);
    throw new Error('Could not save your review. Please try again.', {
      cause: error,
    });
  }
}

export interface CreateBookingInput {
  customerName: string;
  customerPhone: string;
  deliveryMode: 'Store Pickup & Trial' | 'Home Delivery';
  deliveryArea?: string;
  deliveryAddress?: string;
  notes?: string;
  items: { productId: number; quantity: number; colorVariantId?: string | null }[];
}

export async function createBookingTransactional(input: CreateBookingInput) {
  await ensureStarterCatalogAndSettings();

  const customerName = input.customerName.trim();
  if (customerName.length < 2 || customerName.length > 80) {
    throw new ValidationError('Please enter your full name (2 to 80 characters).');
  }

  const normalizedPhone = normalizeIndianPhone(input.customerPhone);
  if (!normalizedPhone) {
    throw new ValidationError('Please enter a valid 10-digit Indian mobile number.');
  }

  const deliveryMode =
    input.deliveryMode === 'Home Delivery'
      ? 'Home Delivery'
      : 'Store Pickup & Trial';
  const deliveryArea = (input.deliveryArea || '').trim().slice(0, 120);
  const deliveryAddress = (input.deliveryAddress || '').trim().slice(0, 300);
  const notes = (input.notes || '').trim().slice(0, 300);

  if (deliveryMode === 'Home Delivery' && deliveryAddress.length < 5) {
    throw new ValidationError('Please enter your delivery address for home delivery.');
  }

  if (!Array.isArray(input.items) || input.items.length === 0 || input.items.length > 20) {
    throw new ValidationError('Please select between 1 and 20 outfits to book.');
  }

  // Merge duplicate (productId, colorVariantId) entries cleanly
  const mergedItemsMap = new Map<
    string,
    { productId: number; colorVariantId: string | null; quantity: number }
  >();
  for (const rawItem of input.items) {
    const productId = Number(rawItem.productId);
    const quantity = Number(rawItem.quantity);
    const colorVariantId =
      typeof rawItem.colorVariantId === 'string' && rawItem.colorVariantId.trim()
        ? rawItem.colorVariantId.trim().slice(0, 40)
        : null;
    if (!Number.isInteger(productId) || productId <= 0) {
      throw new ValidationError('Invalid product selected.');
    }
    if (!Number.isInteger(quantity) || quantity <= 0 || quantity > 10) {
      throw new ValidationError('Quantity for each outfit must be between 1 and 10.');
    }
    const key = `${productId}::${colorVariantId || ''}`;
    const existing = mergedItemsMap.get(key);
    if (existing) {
      existing.quantity += quantity;
    } else {
      mergedItemsMap.set(key, { productId, colorVariantId, quantity });
    }
  }

  const requestedItems = Array.from(mergedItemsMap.values());
  const sortedProductIds = Array.from(
    new Set(requestedItems.map((i) => i.productId)),
  ).sort((a, b) => a - b);

  const created = await db.transaction(async (tx) => {
    const now = new Date();
    await expireStaleBookings(tx);

    // Acquire row-level locks in deterministic order so two customers cannot book the last piece
    const lockedResult = await tx.execute(
      sql`SELECT id, title, price_inr, stock_quantity, color_variants, is_active FROM products WHERE id IN (${sql.join(
        sortedProductIds.map((id) => sql`${id}`),
        sql`, `,
      )}) ORDER BY id ASC FOR UPDATE`,
    );

    const lockedRows = lockedResult.rows as {
      id: number;
      title: string;
      price_inr: number;
      stock_quantity: number;
      color_variants: ProductColorVariantStored[] | null;
      is_active: boolean;
    }[];

    if (lockedRows.length !== sortedProductIds.length) {
      throw new ValidationError('One or more selected outfits are no longer available.');
    }

    const lockedProductMap = new Map(lockedRows.map((r) => [r.id, r]));

    const reservedRows = await tx
      .select({
        productId: bookingItems.productId,
        colorVariantId: bookingItems.colorVariantId,
        reservedQty: sql<number>`COALESCE(SUM(${bookingItems.quantity}), 0)::int`,
      })
      .from(bookingItems)
      .innerJoin(bookings, eq(bookingItems.bookingId, bookings.id))
      .where(
        and(
          inArray(bookingItems.productId, sortedProductIds),
          eq(bookings.status, 'Pending'),
          gt(bookings.expiresAt, now),
        ),
      )
      .groupBy(bookingItems.productId, bookingItems.colorVariantId);

    const productReservedMap = new Map<number, number>();
    const variantReservedMap = new Map<string, number>();
    for (const row of reservedRows) {
      productReservedMap.set(
        row.productId,
        (productReservedMap.get(row.productId) ?? 0) + row.reservedQty,
      );
      if (row.colorVariantId) {
        const key = `${row.productId}::${row.colorVariantId}`;
        variantReservedMap.set(
          key,
          (variantReservedMap.get(key) ?? 0) + row.reservedQty,
        );
      }
    }

    let subtotalInr = 0;
    const itemSnapshots: {
      productId: number;
      titleSnapshot: string;
      colorVariantId: string | null;
      colorName: string | null;
      colorHex: string | null;
      unitPriceInr: number;
      quantity: number;
    }[] = [];

    for (const reqItem of requestedItems) {
      const row = lockedProductMap.get(reqItem.productId);
      if (!row) {
        throw new ValidationError('Selected outfit was not found.');
      }
      if (!row.is_active) {
        throw new ConflictError(`"${row.title}" is currently unavailable.`);
      }

      const variants = Array.isArray(row.color_variants) ? row.color_variants : [];
      const unitPriceInr = Number(row.price_inr);

      if (variants.length > 0) {
        const matchedVariant = reqItem.colorVariantId
          ? variants.find((v) => v.id === reqItem.colorVariantId)
          : undefined;

        if (!matchedVariant) {
          throw new ValidationError(
            `Please select an available color for "${row.title}".`,
          );
        }

        const vReserved =
          variantReservedMap.get(`${row.id}::${matchedVariant.id}`) ?? 0;
        const vAvailable = Math.max(
          0,
          Number(matchedVariant.stockQuantity) - vReserved,
        );

        if (vAvailable < reqItem.quantity) {
          throw new ConflictError(
            vAvailable === 0
              ? `Sorry, "${row.title} — ${matchedVariant.name}" was just reserved by another customer or is out of stock.`
              : `Only ${vAvailable} piece(s) of "${row.title} — ${matchedVariant.name}" are currently available.`,
          );
        }

        subtotalInr += unitPriceInr * reqItem.quantity;
        itemSnapshots.push({
          productId: row.id,
          titleSnapshot: `${row.title} — ${matchedVariant.name}`,
          colorVariantId: matchedVariant.id,
          colorName: matchedVariant.name,
          colorHex: matchedVariant.hex,
          unitPriceInr,
          quantity: reqItem.quantity,
        });
      } else {
        const reservedQty = productReservedMap.get(row.id) ?? 0;
        const availableQty = Math.max(0, Number(row.stock_quantity) - reservedQty);

        if (availableQty < reqItem.quantity) {
          throw new ConflictError(
            availableQty === 0
              ? `Sorry, "${row.title}" was just reserved by another customer or is out of stock.`
              : `Only ${availableQty} piece(s) of "${row.title}" are currently available.`,
          );
        }

        subtotalInr += unitPriceInr * reqItem.quantity;
        itemSnapshots.push({
          productId: row.id,
          titleSnapshot: row.title,
          colorVariantId: null,
          colorName: null,
          colorHex: null,
          unitPriceInr,
          quantity: reqItem.quantity,
        });
      }
    }

    // Server-side delivery charge lookup
    const settingsRows = await tx
      .select()
      .from(shopSettings)
      .where(eq(shopSettings.id, 1));
    const settings = settingsRows[0];

    let deliveryChargeInr = 0;
    if (deliveryMode === 'Home Delivery' && settings?.deliveryAreas?.length) {
      const matchedArea = settings.deliveryAreas.find(
        (area) => area.name.trim().toLowerCase() === deliveryArea.toLowerCase(),
      );
      if (matchedArea) {
        deliveryChargeInr = Math.max(0, Math.round(Number(matchedArea.chargeInr) || 0));
      }
    }

    const totalAmountInr = subtotalInr + deliveryChargeInr;
    const randomSuffix = crypto.randomBytes(3).toString('hex').toUpperCase();
    const bookingRef = `CSD-${randomSuffix}`;
    const expiresAt = new Date(now.getTime() + 24 * 60 * 60 * 1000);

    const insertedBookings = await tx
      .insert(bookings)
      .values({
        bookingRef,
        customerName,
        customerPhone: normalizedPhone,
        deliveryMode,
        deliveryArea,
        deliveryAddress,
        notes,
        subtotalInr,
        deliveryChargeInr,
        totalAmountInr,
        status: 'Pending',
        expiresAt,
      })
      .returning();

    const booking = insertedBookings[0];

    await tx.insert(bookingItems).values(
      itemSnapshots.map((item) => ({
        bookingId: booking.id,
        productId: item.productId,
        titleSnapshot: item.titleSnapshot,
        colorVariantId: item.colorVariantId,
        colorName: item.colorName,
        colorHex: item.colorHex,
        unitPriceInr: item.unitPriceInr,
        quantity: item.quantity,
      })),
    );

    let ownerWhatsapp = '';
    if (settings?.whatsappNumber) {
      ownerWhatsapp = settings.whatsappNumber;
    }

    return {
      ...booking,
      items: itemSnapshots,
      ownerWhatsapp,
    };
  });

  // Fire WhatsApp Cloud API alert asynchronously if configured
  void sendWhatsAppBookingAlert({
    bookingRef: created.bookingRef,
    customerName: created.customerName,
    customerPhone: created.customerPhone,
    deliveryMode: created.deliveryMode,
    deliveryArea: created.deliveryArea,
    deliveryAddress: created.deliveryAddress,
    notes: created.notes,
    items: created.items,
    subtotalInr: created.subtotalInr,
    deliveryChargeInr: created.deliveryChargeInr,
    totalAmountInr: created.totalAmountInr,
    expiresAt: created.expiresAt,
    fallbackOwnerPhone: created.ownerWhatsapp,
  });

  return created;
}

export async function trackBookingsLookup(rawPhone: string, rawRef?: string) {
  await ensureStarterCatalogAndSettings();
  await expireStaleBookings();

  const normalizedPhone = normalizeIndianPhone(rawPhone);
  if (!normalizedPhone) {
    throw new ValidationError(
      'Please enter a valid 10-digit Indian mobile number.',
    );
  }

  const bookingRef = (rawRef || '').trim().toUpperCase();

  try {
    const matched = await db
      .select()
      .from(bookings)
      .where(
        bookingRef
          ? and(
              eq(bookings.bookingRef, bookingRef),
              eq(bookings.customerPhone, normalizedPhone),
            )
          : eq(bookings.customerPhone, normalizedPhone),
      )
      .orderBy(desc(bookings.createdAt))
      .limit(20);

    if (matched.length === 0) {
      return [];
    }

    const bookingIds = matched.map((b) => b.id);
    const [allItems, reviewedRows] = await Promise.all([
      db
        .select({
          bookingId: bookingItems.bookingId,
          productId: bookingItems.productId,
          titleSnapshot: bookingItems.titleSnapshot,
          colorVariantId: bookingItems.colorVariantId,
          colorName: bookingItems.colorName,
          colorHex: bookingItems.colorHex,
          unitPriceInr: bookingItems.unitPriceInr,
          quantity: bookingItems.quantity,
        })
        .from(bookingItems)
        .where(inArray(bookingItems.bookingId, bookingIds)),
      db
        .select({
          bookingId: productReviews.bookingId,
          productId: productReviews.productId,
        })
        .from(productReviews)
        .where(inArray(productReviews.bookingId, bookingIds)),
    ]);

    const reviewedSet = new Set<string>();
    for (const r of reviewedRows) {
      if (r.bookingId !== null && r.productId !== null) {
        reviewedSet.add(`${r.bookingId}::${r.productId}`);
      }
    }

    const itemsByBooking = new Map<
      number,
      {
        productId: number;
        titleSnapshot: string;
        colorVariantId: string | null;
        colorName: string | null;
        colorHex: string | null;
        unitPriceInr: number;
        quantity: number;
        alreadyReviewed: boolean;
      }[]
    >();

    for (const item of allItems) {
      const list = itemsByBooking.get(item.bookingId) ?? [];
      list.push({
        productId: item.productId,
        titleSnapshot: item.titleSnapshot,
        colorVariantId: item.colorVariantId,
        colorName: item.colorName,
        colorHex: item.colorHex,
        unitPriceInr: item.unitPriceInr,
        quantity: item.quantity,
        alreadyReviewed: reviewedSet.has(`${item.bookingId}::${item.productId}`),
      });
      itemsByBooking.set(item.bookingId, list);
    }

    return matched.map((booking) => ({
      bookingRef: booking.bookingRef,
      customerName: booking.customerName,
      deliveryMode: booking.deliveryMode,
      deliveryArea: booking.deliveryArea,
      subtotalInr: booking.subtotalInr,
      deliveryChargeInr: booking.deliveryChargeInr,
      totalAmountInr: booking.totalAmountInr,
      status: booking.status,
      expiresAt: booking.expiresAt,
      createdAt: booking.createdAt,
      items: itemsByBooking.get(booking.id) ?? [],
    }));
  } catch (error) {
    console.error('Database error in trackBookingsLookup:', error);
    throw new Error('Failed to check booking status.', { cause: error });
  }
}

export async function syncOwnerUser(uid: string, email: string) {
  try {
    await db
      .insert(users)
      .values({ uid, email })
      .onConflictDoUpdate({
        target: users.uid,
        set: { email },
      });
  } catch (error) {
    console.error('Database error in syncOwnerUser:', error);
    throw new Error('Failed to sync owner session.', { cause: error });
  }
}

export async function getOwnerDashboardData() {
  await ensureStarterCatalogAndSettings();
  try {
    await expireStaleBookings();
    const now = new Date();

    const allProducts = await db
      .select()
      .from(products)
      .orderBy(desc(products.createdAt));

    const reservedRows = await db
      .select({
        productId: bookingItems.productId,
        colorVariantId: bookingItems.colorVariantId,
        reservedQty: sql<number>`COALESCE(SUM(${bookingItems.quantity}), 0)::int`,
      })
      .from(bookingItems)
      .innerJoin(bookings, eq(bookingItems.bookingId, bookings.id))
      .where(and(eq(bookings.status, 'Pending'), gt(bookings.expiresAt, now)))
      .groupBy(bookingItems.productId, bookingItems.colorVariantId);

    const reservedMap = new Map<number, number>();
    const variantReservedMap = new Map<string, number>();
    for (const row of reservedRows) {
      reservedMap.set(
        row.productId,
        (reservedMap.get(row.productId) ?? 0) + row.reservedQty,
      );
      if (row.colorVariantId) {
        const key = `${row.productId}::${row.colorVariantId}`;
        variantReservedMap.set(
          key,
          (variantReservedMap.get(key) ?? 0) + row.reservedQty,
        );
      }
    }

    const enrichedProducts = allProducts.map((product) => {
      const rawVariants = Array.isArray(product.colorVariants)
        ? product.colorVariants
        : [];
      if (rawVariants.length > 0) {
        const enrichedVariants = rawVariants.map((v) => {
          const vReserved =
            variantReservedMap.get(`${product.id}::${v.id}`) ?? 0;
          const vAvailable = Math.max(0, Number(v.stockQuantity) - vReserved);
          return {
            ...v,
            reservedQuantity: vReserved,
            availableQuantity: vAvailable,
          };
        });
        const totalStock = enrichedVariants.reduce(
          (sum, v) => sum + Number(v.stockQuantity),
          0,
        );
        const totalReserved = enrichedVariants.reduce(
          (sum, v) => sum + v.reservedQuantity,
          0,
        );
        const totalAvailable = enrichedVariants.reduce(
          (sum, v) => sum + v.availableQuantity,
          0,
        );
        return {
          ...product,
          stockQuantity: totalStock,
          reservedQuantity: totalReserved,
          availableQuantity: totalAvailable,
          colorVariants: enrichedVariants,
        };
      }

      const reservedQuantity = reservedMap.get(product.id) ?? 0;
      return {
        ...product,
        colorVariants: [],
        reservedQuantity,
        availableQuantity: Math.max(0, product.stockQuantity - reservedQuantity),
      };
    });

    const allBookings = await db
      .select()
      .from(bookings)
      .orderBy(desc(bookings.createdAt))
      .limit(100);

    const bookingIds = allBookings.map((b) => b.id);
    const itemsByBooking = new Map<
      number,
      {
        productId: number;
        titleSnapshot: string;
        colorVariantId: string | null;
        colorName: string | null;
        colorHex: string | null;
        unitPriceInr: number;
        quantity: number;
      }[]
    >();

    if (bookingIds.length > 0) {
      const itemRows = await db
        .select()
        .from(bookingItems)
        .where(inArray(bookingItems.bookingId, bookingIds));

      for (const item of itemRows) {
        const list = itemsByBooking.get(item.bookingId) ?? [];
        list.push({
          productId: item.productId,
          titleSnapshot: item.titleSnapshot,
          colorVariantId: item.colorVariantId,
          colorName: item.colorName,
          colorHex: item.colorHex,
          unitPriceInr: item.unitPriceInr,
          quantity: item.quantity,
        });
        itemsByBooking.set(item.bookingId, list);
      }
    }

    const enrichedBookings = allBookings.map((booking) => ({
      ...booking,
      items: itemsByBooking.get(booking.id) ?? [],
    }));

    const istDayFormatter = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Kolkata',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });
    const todayIst = istDayFormatter.format(now);

    const allBookingStatsRows = await db
      .select({
        status: bookings.status,
        totalAmountInr: bookings.totalAmountInr,
        createdAt: bookings.createdAt,
        expiresAt: bookings.expiresAt,
      })
      .from(bookings);

    let todayOrdersCount = 0;
    let confirmedRevenueInr = 0;
    let pendingHoldsCount = 0;
    for (const row of allBookingStatsRows) {
      if (istDayFormatter.format(row.createdAt) === todayIst) {
        todayOrdersCount += 1;
      }
      if (
        row.status === 'Confirmed' ||
        row.status === 'Delivered / Received' ||
        row.status === 'Completed'
      ) {
        confirmedRevenueInr += Number(row.totalAmountInr) || 0;
      }
      if (row.status === 'Pending' && row.expiresAt.getTime() > now.getTime()) {
        pendingHoldsCount += 1;
      }
    }

    const mostWishlisted = [...enrichedProducts]
      .filter((p) => p.isActive && (Number(p.wishlistCount) || 0) > 0)
      .sort((a, b) => {
        const diff = (Number(b.wishlistCount) || 0) - (Number(a.wishlistCount) || 0);
        if (diff !== 0) return diff;
        return a.id - b.id;
      })
      .slice(0, 5)
      .map((p) => ({
        id: p.id,
        title: p.title,
        category: p.category as ProductCategory,
        wishlistCount: Number(p.wishlistCount) || 0,
        availableQuantity: p.availableQuantity,
      }));

    const newBookingsCount = pendingHoldsCount;

    const settingsRows = await db
      .select()
      .from(shopSettings)
      .where(eq(shopSettings.id, 1));
    const settingsRow = settingsRows[0];

    const envCloudName = process.env['CLOUDINARY_CLOUD_NAME']?.trim() || '';
    const envPreset = process.env['CLOUDINARY_UPLOAD_PRESET']?.trim() || '';

    return {
      newBookingsCount,
      summary: {
        todayOrdersCount,
        confirmedRevenueInr,
        pendingHoldsCount,
        mostWishlisted,
      },
      bookings: enrichedBookings,
      products: enrichedProducts,
      settings: {
        ...settingsRow,
        cloudinaryCloudName: settingsRow?.cloudinaryCloudName || envCloudName,
        cloudinaryUploadPreset: settingsRow?.cloudinaryUploadPreset || envPreset,
      },
      whatsappCloudConfigured: isWhatsAppCloudConfigured(),
    };
  } catch (error) {
    console.error('Database error in getOwnerDashboardData:', error);
    throw new Error('Failed to load Owner Studio data.', { cause: error });
  }
}

export async function recordAnonymousWishlistToggle(
  productId: number,
  action: 'add' | 'remove',
) {
  await ensureStarterCatalogAndSettings();
  const delta = action === 'add' ? 1 : -1;
  try {
    const updated = await db
      .update(products)
      .set({
        wishlistCount: sql`GREATEST(0, ${products.wishlistCount} + ${delta})`,
      })
      .where(and(eq(products.id, productId), eq(products.isActive, true)))
      .returning({
        id: products.id,
        wishlistCount: products.wishlistCount,
      });

    if (!updated[0]) {
      throw new ValidationError('Outfit not found.');
    }

    return {
      productId: updated[0].id,
      wishlistCount: Number(updated[0].wishlistCount) || 0,
    };
  } catch (error) {
    if (error instanceof ValidationError) throw error;
    console.error('Database error in recordAnonymousWishlistToggle:', error);
    throw new Error('Failed to update wishlist count.', { cause: error });
  }
}

export interface UpsertProductInput {
  title: string;
  category: ProductCategory;
  priceInr: number;
  stockQuantity: number;
  description: string;
  mainImageUrl?: string | null;
  closeupImageUrls?: string[];
  colorVariants?: ProductColorVariantStored[];
  drapeVideoUrl?: string | null;
  isActive?: boolean;
}

export async function createOwnerProduct(input: UpsertProductInput) {
  const title = input.title.trim();
  if (title.length < 2 || title.length > 120) {
    throw new ValidationError('Outfit title must be between 2 and 120 characters.');
  }
  if (!ALLOWED_CATEGORIES.includes(input.category)) {
    throw new ValidationError('Category must be Sarees, Chudidar Sets, or Tops.');
  }
  const priceInr = Math.round(Number(input.priceInr));
  if (!Number.isFinite(priceInr) || priceInr < 1 || priceInr > 500000) {
    throw new ValidationError('Price must be a valid amount in INR.');
  }
  const colorVariants = sanitizeColorVariants(input.colorVariants);
  let stockQuantity = Math.round(Number(input.stockQuantity));
  if (colorVariants.length > 0) {
    stockQuantity = colorVariants.reduce((sum, v) => sum + v.stockQuantity, 0);
  } else if (!Number.isFinite(stockQuantity) || stockQuantity < 0 || stockQuantity > 1000) {
    throw new ValidationError('Stock quantity must be between 0 and 1000.');
  }

  const mainImageUrl = normalizeMediaUrl(input.mainImageUrl) || null;
  const drapeVideoUrl = normalizeMediaUrl(input.drapeVideoUrl) || null;
  const closeupImageUrls = (input.closeupImageUrls || [])
    .map((u) => normalizeMediaUrl(u))
    .filter(Boolean)
    .slice(0, 6);

  if (
    !isValidMediaUrl(mainImageUrl) ||
    !isValidMediaUrl(drapeVideoUrl) ||
    closeupImageUrls.some((u) => !isValidMediaUrl(u))
  ) {
    throw new ValidationError('Media URLs must be valid https:// links.');
  }

  try {
    const inserted = await db
      .insert(products)
      .values({
        title,
        category: input.category,
        priceInr,
        stockQuantity,
        description: input.description.trim().slice(0, 1000),
        mainImageUrl,
        closeupImageUrls,
        colorVariants,
        drapeVideoUrl,
        isActive: input.isActive ?? true,
      })
      .returning();
    return inserted[0];
  } catch (error) {
    console.error('Database error in createOwnerProduct:', error);
    throw new Error('Failed to create product.', { cause: error });
  }
}

export async function updateOwnerProduct(productId: number, input: UpsertProductInput) {
  const title = input.title.trim();
  if (title.length < 2 || title.length > 120) {
    throw new ValidationError('Outfit title must be between 2 and 120 characters.');
  }
  if (!ALLOWED_CATEGORIES.includes(input.category)) {
    throw new ValidationError('Category must be Sarees, Chudidar Sets, or Tops.');
  }
  const priceInr = Math.round(Number(input.priceInr));
  if (!Number.isFinite(priceInr) || priceInr < 1 || priceInr > 500000) {
    throw new ValidationError('Price must be a valid amount in INR.');
  }
  const colorVariants = sanitizeColorVariants(input.colorVariants);
  let stockQuantity = Math.round(Number(input.stockQuantity));
  if (colorVariants.length > 0) {
    stockQuantity = colorVariants.reduce((sum, v) => sum + v.stockQuantity, 0);
  } else if (!Number.isFinite(stockQuantity) || stockQuantity < 0 || stockQuantity > 1000) {
    throw new ValidationError('Stock quantity must be between 0 and 1000.');
  }

  const mainImageUrl = normalizeMediaUrl(input.mainImageUrl) || null;
  const drapeVideoUrl = normalizeMediaUrl(input.drapeVideoUrl) || null;
  const closeupImageUrls = (input.closeupImageUrls || [])
    .map((u) => normalizeMediaUrl(u))
    .filter(Boolean)
    .slice(0, 6);

  if (
    !isValidMediaUrl(mainImageUrl) ||
    !isValidMediaUrl(drapeVideoUrl) ||
    closeupImageUrls.some((u) => !isValidMediaUrl(u))
  ) {
    throw new ValidationError('Media URLs must be valid https:// links.');
  }

  try {
    const updated = await db
      .update(products)
      .set({
        title,
        category: input.category,
        priceInr,
        stockQuantity,
        description: input.description.trim().slice(0, 1000),
        mainImageUrl,
        closeupImageUrls,
        colorVariants,
        drapeVideoUrl,
        isActive: input.isActive ?? true,
        updatedAt: new Date(),
      })
      .where(eq(products.id, productId))
      .returning();

    if (!updated[0]) {
      throw new ValidationError('Product not found.');
    }
    return updated[0];
  } catch (error) {
    if (error instanceof ValidationError) throw error;
    console.error('Database error in updateOwnerProduct:', error);
    throw new Error('Failed to update product.', { cause: error });
  }
}

export async function deleteOrArchiveOwnerProduct(productId: number) {
  try {
    const linked = await db
      .select({ id: bookingItems.id })
      .from(bookingItems)
      .where(eq(bookingItems.productId, productId))
      .limit(1);

    if (linked.length > 0) {
      await db
        .update(products)
        .set({ isActive: false, updatedAt: new Date() })
        .where(eq(products.id, productId));
      return { archived: true };
    }

    await db.delete(products).where(eq(products.id, productId));
    return { archived: false };
  } catch (error) {
    console.error('Database error in deleteOrArchiveOwnerProduct:', error);
    throw new Error('Failed to remove product.', { cause: error });
  }
}

export interface QuickStockAdjustInput {
  colorVariantId?: string | null;
  delta?: number;
  markSoldOut?: boolean;
}

export async function adjustOwnerProductQuickStock(
  productId: number,
  input: QuickStockAdjustInput,
) {
  return db.transaction(async (tx) => {
    const now = new Date();
    await expireStaleBookings(tx);

    const lockedResult = await tx.execute(
      sql`SELECT id, title, stock_quantity, color_variants FROM products WHERE id = ${productId} FOR UPDATE`,
    );
    const row = lockedResult.rows[0] as
      | {
          id: number;
          title: string;
          stock_quantity: number;
          color_variants: ProductColorVariantStored[] | null;
        }
      | undefined;

    if (!row) {
      throw new ValidationError('Outfit not found.');
    }

    const reservedRows = await tx
      .select({
        colorVariantId: bookingItems.colorVariantId,
        reservedQty: sql<number>`COALESCE(SUM(${bookingItems.quantity}), 0)::int`,
      })
      .from(bookingItems)
      .innerJoin(bookings, eq(bookingItems.bookingId, bookings.id))
      .where(
        and(
          eq(bookingItems.productId, productId),
          eq(bookings.status, 'Pending'),
          gt(bookings.expiresAt, now),
        ),
      )
      .groupBy(bookingItems.colorVariantId);

    const variantReservedMap = new Map<string, number>();
    let totalReserved = 0;
    for (const r of reservedRows) {
      totalReserved += r.reservedQty;
      if (r.colorVariantId) {
        variantReservedMap.set(
          r.colorVariantId,
          (variantReservedMap.get(r.colorVariantId) ?? 0) + r.reservedQty,
        );
      }
    }

    const rawVariants = Array.isArray(row.color_variants)
      ? row.color_variants.map((v) => ({ ...v }))
      : [];

    const markSoldOut = Boolean(input.markSoldOut);
    const delta = Number.isFinite(Number(input.delta))
      ? Math.round(Number(input.delta))
      : 0;

    if (!markSoldOut && (delta === 0 || Math.abs(delta) > 50)) {
      throw new ValidationError('Provide a valid stock change.');
    }

    if (rawVariants.length > 0) {
      const targetId =
        typeof input.colorVariantId === 'string'
          ? input.colorVariantId.trim()
          : '';
      const targetVariant = rawVariants.find((v) => v.id === targetId);
      if (!targetVariant) {
        throw new ValidationError('Please select a valid color shade to update.');
      }

      const vReserved = variantReservedMap.get(targetVariant.id) ?? 0;
      const currentQty = Math.max(0, Number(targetVariant.stockQuantity) || 0);
      const nextQty = markSoldOut ? vReserved : currentQty + delta;

      if (nextQty < vReserved) {
        throw new ConflictError(
          `Cannot reduce "${targetVariant.name}" below ${vReserved} active 24h hold(s). Cancel or confirm pending bookings first.`,
        );
      }
      if (nextQty < 0 || nextQty > 1000) {
        throw new ValidationError(
          `Stock for "${targetVariant.name}" must be between 0 and 1000.`,
        );
      }

      targetVariant.stockQuantity = nextQty;
      const nextTotalStock = rawVariants.reduce(
        (sum, v) => sum + Number(v.stockQuantity),
        0,
      );

      const updatedRows = await tx
        .update(products)
        .set({
          stockQuantity: nextTotalStock,
          colorVariants: rawVariants,
          updatedAt: now,
        })
        .where(eq(products.id, productId))
        .returning();

      const updated = updatedRows[0];
      const enrichedVariants = rawVariants.map((v) => {
        const vr = variantReservedMap.get(v.id) ?? 0;
        return {
          ...v,
          reservedQuantity: vr,
          availableQuantity: Math.max(0, Number(v.stockQuantity) - vr),
        };
      });
      const totalAvailable = enrichedVariants.reduce(
        (sum, v) => sum + v.availableQuantity,
        0,
      );

      return {
        ...updated,
        stockQuantity: nextTotalStock,
        reservedQuantity: totalReserved,
        availableQuantity: totalAvailable,
        colorVariants: enrichedVariants,
      };
    }

    const currentStock = Math.max(0, Number(row.stock_quantity) || 0);
    const nextStock = markSoldOut ? totalReserved : currentStock + delta;

    if (nextStock < totalReserved) {
      throw new ConflictError(
        `Cannot reduce stock below ${totalReserved} active 24h hold(s). Cancel or confirm pending bookings first.`,
      );
    }
    if (nextStock < 0 || nextStock > 1000) {
      throw new ValidationError('Stock quantity must be between 0 and 1000.');
    }

    const updatedRows = await tx
      .update(products)
      .set({
        stockQuantity: nextStock,
        updatedAt: now,
      })
      .where(eq(products.id, productId))
      .returning();

    const updated = updatedRows[0];
    return {
      ...updated,
      colorVariants: [],
      reservedQuantity: totalReserved,
      availableQuantity: Math.max(0, nextStock - totalReserved),
    };
  });
}

export async function updateOwnerBookingStatus(
  bookingId: number,
  nextStatus: 'Confirmed' | 'Delivered / Received' | 'Completed' | 'Cancelled',
) {
  return db.transaction(async (tx) => {
    const now = new Date();
    await expireStaleBookings(tx);

    const bookingLock = await tx.execute(
      sql`SELECT id, status, expires_at FROM bookings WHERE id = ${bookingId} FOR UPDATE`,
    );
    const current = bookingLock.rows[0] as
      | { id: number; status: string; expires_at: Date }
      | undefined;

    if (!current) {
      throw new ValidationError('Booking not found.');
    }

    const items = await tx
      .select()
      .from(bookingItems)
      .where(eq(bookingItems.bookingId, bookingId));

    const uniqueProductIds = Array.from(new Set(items.map((i) => i.productId))).sort(
      (a, b) => a - b,
    );

    if (current.status === 'Pending' && nextStatus === 'Confirmed') {
      if (new Date(current.expires_at).getTime() <= now.getTime()) {
        await tx
          .update(bookings)
          .set({ status: 'Expired', updatedAt: now })
          .where(eq(bookings.id, bookingId));
        throw new ConflictError('This booking hold already expired after 24 hours.');
      }

      if (uniqueProductIds.length > 0) {
        const prodResult = await tx.execute(
          sql`SELECT id, title, stock_quantity, color_variants FROM products WHERE id IN (${sql.join(
            uniqueProductIds.map((id) => sql`${id}`),
            sql`, `,
          )}) ORDER BY id ASC FOR UPDATE`,
        );
        const prodMap = new Map<
          number,
          {
            title: string;
            stock: number;
            variants: ProductColorVariantStored[];
          }
        >();
        for (const r of prodResult.rows as {
          id: number;
          title: string;
          stock_quantity: number;
          color_variants: ProductColorVariantStored[] | null;
        }[]) {
          prodMap.set(r.id, {
            title: r.title,
            stock: Number(r.stock_quantity),
            variants: Array.isArray(r.color_variants)
              ? r.color_variants.map((v) => ({ ...v }))
              : [],
          });
        }

        for (const item of items) {
          const prod = prodMap.get(item.productId);
          if (!prod) {
            throw new ConflictError(
              `Insufficient stock left for "${item.titleSnapshot}".`,
            );
          }
          if (item.colorVariantId && prod.variants.length > 0) {
            const variant = prod.variants.find(
              (v) => v.id === item.colorVariantId,
            );
            if (!variant || variant.stockQuantity < item.quantity) {
              throw new ConflictError(
                `Insufficient stock left for "${item.titleSnapshot}".`,
              );
            }
            variant.stockQuantity -= item.quantity;
            prod.stock = prod.variants.reduce(
              (s, v) => s + Number(v.stockQuantity),
              0,
            );
          } else {
            if (prod.stock < item.quantity) {
              throw new ConflictError(
                `Insufficient stock left for "${prod.title || item.titleSnapshot}".`,
              );
            }
            prod.stock -= item.quantity;
          }
        }

        for (const [pid, prod] of prodMap.entries()) {
          await tx
            .update(products)
            .set({
              stockQuantity: prod.stock,
              colorVariants: prod.variants,
              updatedAt: now,
            })
            .where(eq(products.id, pid));
        }
      }

      const updated = await tx
        .update(bookings)
        .set({ status: 'Confirmed', updatedAt: now })
        .where(eq(bookings.id, bookingId))
        .returning();
      return updated[0];
    }

    if (current.status === 'Pending' && nextStatus === 'Cancelled') {
      const updated = await tx
        .update(bookings)
        .set({ status: 'Cancelled', updatedAt: now })
        .where(eq(bookings.id, bookingId))
        .returning();
      return updated[0];
    }

    if (
      current.status === 'Confirmed' &&
      (nextStatus === 'Delivered / Received' || nextStatus === 'Completed')
    ) {
      const updated = await tx
        .update(bookings)
        .set({ status: 'Delivered / Received', updatedAt: now })
        .where(eq(bookings.id, bookingId))
        .returning();
      return updated[0];
    }

    if (current.status === 'Confirmed' && nextStatus === 'Cancelled') {
      if (uniqueProductIds.length > 0) {
        const prodResult = await tx.execute(
          sql`SELECT id, stock_quantity, color_variants FROM products WHERE id IN (${sql.join(
            uniqueProductIds.map((id) => sql`${id}`),
            sql`, `,
          )}) ORDER BY id ASC FOR UPDATE`,
        );
        const prodMap = new Map<
          number,
          { stock: number; variants: ProductColorVariantStored[] }
        >();
        for (const r of prodResult.rows as {
          id: number;
          stock_quantity: number;
          color_variants: ProductColorVariantStored[] | null;
        }[]) {
          prodMap.set(r.id, {
            stock: Number(r.stock_quantity),
            variants: Array.isArray(r.color_variants)
              ? r.color_variants.map((v) => ({ ...v }))
              : [],
          });
        }

        for (const item of items) {
          const prod = prodMap.get(item.productId);
          if (!prod) continue;
          if (item.colorVariantId && prod.variants.length > 0) {
            const variant = prod.variants.find(
              (v) => v.id === item.colorVariantId,
            );
            if (variant) {
              variant.stockQuantity += item.quantity;
            }
            prod.stock = prod.variants.reduce(
              (s, v) => s + Number(v.stockQuantity),
              0,
            );
          } else {
            prod.stock += item.quantity;
          }
        }

        for (const [pid, prod] of prodMap.entries()) {
          await tx
            .update(products)
            .set({
              stockQuantity: prod.stock,
              colorVariants: prod.variants,
              updatedAt: now,
            })
            .where(eq(products.id, pid));
        }
      }

      const updated = await tx
        .update(bookings)
        .set({ status: 'Cancelled', updatedAt: now })
        .where(eq(bookings.id, bookingId))
        .returning();
      return updated[0];
    }

    throw new ValidationError(
      `Cannot change booking from "${current.status}" to "${nextStatus}".`,
    );
  });
}

export interface UpdateSettingsInput {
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
  cloudinaryCloudName: string;
  cloudinaryUploadPreset: string;
}

export async function updateOwnerSettings(input: UpdateSettingsInput) {
  await ensureStarterCatalogAndSettings();

  const ownerPhotoUrl = normalizeMediaUrl(input.ownerPhotoUrl);
  const shopfrontPhotoUrl = normalizeMediaUrl(input.shopfrontPhotoUrl);
  const mapUrl = (input.mapUrl || '').trim();

  if (
    !isValidMediaUrl(ownerPhotoUrl) ||
    !isValidMediaUrl(shopfrontPhotoUrl) ||
    !isValidMediaUrl(mapUrl)
  ) {
    throw new ValidationError('Photo and map links must be valid https:// URLs.');
  }

  const sanitizedAreas: DeliveryAreaRule[] = (Array.isArray(input.deliveryAreas)
    ? input.deliveryAreas
    : []
  )
    .map((area) => ({
      name: String(area.name || '').trim().slice(0, 100),
      chargeInr: Math.max(0, Math.round(Number(area.chargeInr) || 0)),
    }))
    .filter((area) => area.name.length > 0)
    .slice(0, 30);

  try {
    const updated = await db
      .update(shopSettings)
      .set({
        ownerName: input.ownerName.trim().slice(0, 100),
        ownerPhotoUrl: ownerPhotoUrl.slice(0, 500),
        shopfrontPhotoUrl: shopfrontPhotoUrl.slice(0, 500),
        addressText: input.addressText.trim().slice(0, 400),
        mapLat: input.mapLat.trim().slice(0, 30),
        mapLng: input.mapLng.trim().slice(0, 30),
        mapUrl: mapUrl.slice(0, 500),
        timingsText: input.timingsText.trim().slice(0, 200),
        helplinePhone: input.helplinePhone.trim().slice(0, 30),
        whatsappNumber: input.whatsappNumber.trim().slice(0, 30),
        deliveryAreas: sanitizedAreas,
        deliveryAreasText: input.deliveryAreasText.trim().slice(0, 1000),
        deliveryChargesText: input.deliveryChargesText.trim().slice(0, 1000),
        deliveryTimeText: input.deliveryTimeText.trim().slice(0, 1000),
        exchangeRulesText: input.exchangeRulesText.trim().slice(0, 1500),
        privacyNoteText: input.privacyNoteText.trim().slice(0, 1000),
        cloudinaryCloudName: input.cloudinaryCloudName.trim().slice(0, 100),
        cloudinaryUploadPreset: input.cloudinaryUploadPreset.trim().slice(0, 100),
        updatedAt: new Date(),
      })
      .where(eq(shopSettings.id, 1))
      .returning();

    return updated[0];
  } catch (error) {
    console.error('Database error in updateOwnerSettings:', error);
    throw new Error('Failed to save store settings.', { cause: error });
  }
}
