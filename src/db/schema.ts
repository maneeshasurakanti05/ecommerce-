import { relations } from 'drizzle-orm';
import {
  boolean,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from 'drizzle-orm/pg-core';

export interface DeliveryAreaRule {
  name: string;
  chargeInr: number;
}

export interface ProductColorVariantStored {
  id: string;
  name: string;
  hex: string;
  imageUrl: string;
  stockQuantity: number;
}

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const products = pgTable('products', {
  id: serial('id').primaryKey(),
  title: text('title').notNull(),
  category: text('category').notNull(), // 'Sarees' | 'Chudidar Sets' | 'Tops'
  priceInr: integer('price_inr').notNull(),
  stockQuantity: integer('stock_quantity').notNull().default(1),
  description: text('description').notNull().default(''),
  mainImageUrl: text('main_image_url'),
  closeupImageUrls: jsonb('closeup_image_urls').$type<string[]>().notNull().default([]),
  colorVariants: jsonb('color_variants').$type<ProductColorVariantStored[]>().notNull().default([]),
  drapeVideoUrl: text('drape_video_url'),
  wishlistCount: integer('wishlist_count').notNull().default(0),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const bookings = pgTable('bookings', {
  id: serial('id').primaryKey(),
  bookingRef: text('booking_ref').notNull().unique(),
  customerName: text('customer_name').notNull(),
  customerPhone: text('customer_phone').notNull(),
  deliveryMode: text('delivery_mode').notNull(), // 'Store Pickup & Trial' | 'Home Delivery'
  deliveryArea: text('delivery_area').notNull().default(''),
  deliveryAddress: text('delivery_address').notNull().default(''),
  notes: text('notes').notNull().default(''),
  subtotalInr: integer('subtotal_inr').notNull(),
  deliveryChargeInr: integer('delivery_charge_inr').notNull().default(0),
  totalAmountInr: integer('total_amount_inr').notNull(),
  status: text('status').notNull().default('Pending'), // 'Pending' | 'Confirmed' | 'Delivered / Received' | 'Cancelled' | 'Expired'
  expiresAt: timestamp('expires_at').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const bookingItems = pgTable('booking_items', {
  id: serial('id').primaryKey(),
  bookingId: integer('booking_id')
    .references(() => bookings.id, { onDelete: 'cascade' })
    .notNull(),
  productId: integer('product_id')
    .references(() => products.id, { onDelete: 'restrict' })
    .notNull(),
  titleSnapshot: text('title_snapshot').notNull(),
  colorVariantId: text('color_variant_id'),
  colorName: text('color_name'),
  colorHex: text('color_hex'),
  unitPriceInr: integer('unit_price_inr').notNull(),
  quantity: integer('quantity').notNull(),
});

export const shopSettings = pgTable('shop_settings', {
  id: integer('id').primaryKey().default(1),
  ownerName: text('owner_name').notNull().default(''),
  ownerPhotoUrl: text('owner_photo_url').notNull().default(''),
  shopfrontPhotoUrl: text('shopfront_photo_url').notNull().default(''),
  addressText: text('address_text').notNull().default(''),
  mapLat: text('map_lat').notNull().default(''),
  mapLng: text('map_lng').notNull().default(''),
  mapUrl: text('map_url').notNull().default(''),
  timingsText: text('timings_text').notNull().default(''),
  helplinePhone: text('helpline_phone').notNull().default(''),
  whatsappNumber: text('whatsapp_number').notNull().default(''),
  deliveryAreas: jsonb('delivery_areas').$type<DeliveryAreaRule[]>().notNull().default([]),
  deliveryAreasText: text('delivery_areas_text').notNull().default(''),
  deliveryChargesText: text('delivery_charges_text').notNull().default(''),
  deliveryTimeText: text('delivery_time_text').notNull().default(''),
  exchangeRulesText: text('exchange_rules_text').notNull().default(''),
  privacyNoteText: text('privacy_note_text').notNull().default(''),
  cloudinaryCloudName: text('cloudinary_cloud_name').notNull().default(''),
  cloudinaryUploadPreset: text('cloudinary_upload_preset').notNull().default(''),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const productReviews = pgTable(
  'product_reviews',
  {
    id: serial('id').primaryKey(),
    bookingId: integer('booking_id').references(() => bookings.id, {
      onDelete: 'set null',
    }),
    productId: integer('product_id').references(() => products.id, {
      onDelete: 'set null',
    }),
    productTitleSnapshot: text('product_title_snapshot').notNull().default(''),
    reviewerName: text('reviewer_name').notNull(),
    reviewerCity: text('reviewer_city').notNull().default(''),
    rating: integer('rating').notNull(),
    title: text('title').notNull().default(''),
    comment: text('comment').notNull(),
    verifiedPurchase: boolean('verified_purchase').notNull().default(false),
    isFeatured: boolean('is_featured').notNull().default(false),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('product_reviews_booking_product_uidx').on(
      table.bookingId,
      table.productId,
    ),
  ],
);

export const bookingsRelations = relations(bookings, ({ many }) => ({
  items: many(bookingItems),
}));

export const bookingItemsRelations = relations(bookingItems, ({ one }) => ({
  booking: one(bookings, {
    fields: [bookingItems.bookingId],
    references: [bookings.id],
  }),
  product: one(products, {
    fields: [bookingItems.productId],
    references: [products.id],
  }),
}));

export const productReviewsRelations = relations(productReviews, ({ one }) => ({
  booking: one(bookings, {
    fields: [productReviews.bookingId],
    references: [bookings.id],
  }),
  product: one(products, {
    fields: [productReviews.productId],
    references: [products.id],
  }),
}));
