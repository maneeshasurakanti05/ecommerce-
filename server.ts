import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { requireOwner, type AuthRequest } from './src/middleware/auth.ts';
import {
  checkBookingRateLimit,
  getClientIp,
  reviewSubmissionRateLimit,
  trackBookingRateLimit,
  wishlistActionRateLimit,
} from './src/server/rateLimiter.ts';
import {
  adjustOwnerProductQuickStock,
  ConflictError,
  createBookingTransactional,
  createOwnerProduct,
  createPublicReview,
  deleteOrArchiveOwnerProduct,
  ForbiddenError,
  getOwnerDashboardData,
  getPublicCatalog,
  getPublicReviewsAndSummary,
  getPublicSettings,
  normalizeIndianPhone,
  recordAnonymousWishlistToggle,
  syncOwnerUser,
  trackBookingsLookup,
  updateOwnerBookingStatus,
  updateOwnerProduct,
  updateOwnerSettings,
  ValidationError,
} from './src/server/storeService.ts';

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '1mb' }));

  // Public storefront endpoints (zero login required)
  app.get('/api/storefront', async (_req, res) => {
    try {
      const [products, settings, reviewsData] = await Promise.all([
        getPublicCatalog(),
        getPublicSettings(),
        getPublicReviewsAndSummary(),
      ]);
      res.json({
        products,
        settings,
        reviews: reviewsData.reviews,
        ratingSummary: reviewsData.ratingSummary,
      });
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Failed to load storefront.';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/products/:id/wishlist', wishlistActionRateLimit, async (req, res) => {
    const productId = Number(req.params.id);
    if (!Number.isInteger(productId) || productId <= 0) {
      res.status(400).json({ error: 'Invalid outfit ID.' });
      return;
    }
    const rawAction = req.body?.action;
    if (rawAction !== 'add' && rawAction !== 'remove') {
      res.status(400).json({ error: 'Wishlist action must be add or remove.' });
      return;
    }
    try {
      const result = await recordAnonymousWishlistToggle(productId, rawAction);
      res.json(result);
    } catch (error) {
      if (error instanceof ValidationError) {
        res.status(404).json({ error: error.message });
        return;
      }
      console.error('Wishlist endpoint error:', error);
      res.status(500).json({ error: 'Could not update wishlist count.' });
    }
  });

  app.post('/api/reviews', reviewSubmissionRateLimit, async (req, res) => {
    try {
      const body = req.body ?? {};
      const parsedProductId = Number(body.productId);

      const created = await createPublicReview({
        bookingRef: String(body.bookingRef || ''),
        customerPhone: String(body.customerPhone || ''),
        productId: parsedProductId,
        reviewerName: String(body.reviewerName || ''),
        reviewerCity: String(body.reviewerCity || ''),
        rating: Number(body.rating),
        title: String(body.title || ''),
        comment: String(body.comment || ''),
      });

      res.status(201).json(created);
    } catch (error) {
      if (error instanceof ValidationError) {
        res.status(400).json({ error: error.message });
        return;
      }
      if (error instanceof ForbiddenError) {
        res.status(403).json({ error: error.message });
        return;
      }
      if (error instanceof ConflictError) {
        res.status(409).json({ error: error.message });
        return;
      }
      console.error('Review endpoint error:', error);
      res.status(500).json({ error: 'Could not save review. Please try again.' });
    }
  });

  app.post('/api/bookings', async (req, res) => {
    try {
      const body = req.body ?? {};
      const ip = getClientIp(req);
      const normalizedPhone = normalizeIndianPhone(String(body.customerPhone || ''));
      if (!normalizedPhone) {
        res.status(400).json({
          error: 'Please enter a valid 10-digit Indian mobile number.',
        });
        return;
      }

      const itemSignature = Array.isArray(body.items)
        ? body.items
            .map(
              (i: {
                productId?: unknown;
                colorVariantId?: unknown;
                quantity?: unknown;
              }) => `${i.productId}:${i.colorVariantId || ''}:${i.quantity}`,
            )
            .sort()
            .join(',')
        : '';
      const signature = `${normalizedPhone}|${itemSignature}|${String(body.deliveryMode || '')}`;

      const rateCheck = checkBookingRateLimit(ip, normalizedPhone, signature);
      if (!rateCheck.allowed) {
        res.status(429).json({
          error: rateCheck.reason,
          retryAfterMinutes: rateCheck.retryAfterMinutes,
        });
        return;
      }

      const created = await createBookingTransactional({
        customerName: String(body.customerName || ''),
        customerPhone: normalizedPhone,
        deliveryMode:
          body.deliveryMode === 'Home Delivery'
            ? 'Home Delivery'
            : 'Store Pickup & Trial',
        deliveryArea: String(body.deliveryArea || ''),
        deliveryAddress: String(body.deliveryAddress || ''),
        notes: String(body.notes || ''),
        items: Array.isArray(body.items) ? body.items : [],
      });

      res.status(201).json({
        booking: {
          bookingRef: created.bookingRef,
          customerName: created.customerName,
          deliveryMode: created.deliveryMode,
          deliveryArea: created.deliveryArea,
          subtotalInr: created.subtotalInr,
          deliveryChargeInr: created.deliveryChargeInr,
          totalAmountInr: created.totalAmountInr,
          status: created.status,
          expiresAt: created.expiresAt,
          createdAt: created.createdAt,
          items: created.items,
        },
      });
    } catch (error) {
      if (error instanceof ConflictError) {
        res.status(409).json({ error: error.message });
        return;
      }
      if (error instanceof ValidationError) {
        res.status(400).json({ error: error.message });
        return;
      }
      console.error('Booking endpoint error:', error);
      res.status(500).json({ error: 'Could not complete booking. Please try again.' });
    }
  });

  app.post('/api/bookings/track', trackBookingRateLimit, async (req, res) => {
    try {
      const bookingRef = String(req.body?.bookingRef || '').trim();
      const customerPhone = String(req.body?.customerPhone || '').trim();

      if (!customerPhone) {
        res.status(400).json({
          error: 'Please enter your 10-digit mobile number.',
        });
        return;
      }

      const results = await trackBookingsLookup(customerPhone, bookingRef);
      if (results.length === 0) {
        res.status(404).json({
          error: bookingRef
            ? 'No booking found matching that booking number and phone number.'
            : 'No bookings found for that mobile number.',
        });
        return;
      }

      res.json({ bookings: results, booking: results[0] });
    } catch (error) {
      if (error instanceof ValidationError) {
        res.status(400).json({ error: error.message });
        return;
      }
      console.error('Track booking error:', error);
      res.status(500).json({ error: 'Unable to track booking right now.' });
    }
  });

  // Owner Studio endpoints (Google Sign-In + Owner Email verified)
  app.get('/api/owner/dashboard', requireOwner, async (req: AuthRequest, res) => {
    try {
      const uid = req.user!.uid;
      const email = req.user!.email ?? '';
      await syncOwnerUser(uid, email);
      const data = await getOwnerDashboardData();
      res.json({ ...data, ownerEmail: email });
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Failed to load Owner Studio.';
      res.status(500).json({ error: message });
    }
  });

  app.post(
    '/api/owner/cloudinary-upload',
    express.raw({ type: '*/*', limit: '25mb' }),
    requireOwner,
    async (req, res) => {
      try {
        const buffer = req.body;
        if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
          res.status(400).json({ error: 'No file received to upload.' });
          return;
        }

        const headerCloud = String(req.headers['x-cloud-name'] || '').trim();
        const headerPreset = String(req.headers['x-upload-preset'] || '').trim();
        const resourceType =
          req.headers['x-resource-type'] === 'video' ? 'video' : 'image';
        const mimeType =
          String(req.headers['content-type'] || '').split(';')[0].trim() ||
          (resourceType === 'video' ? 'video/mp4' : 'image/jpeg');
        const rawFileName = String(req.headers['x-file-name'] || '');
        const fileName = rawFileName
          ? decodeURIComponent(rawFileName)
          : resourceType === 'video'
          ? 'drape.mp4'
          : 'photo.jpg';

        let cloudName = headerCloud;
        let uploadPreset = headerPreset;
        if (!cloudName || !uploadPreset) {
          const dashboard = await getOwnerDashboardData();
          cloudName = cloudName || dashboard.settings.cloudinaryCloudName || '';
          uploadPreset =
            uploadPreset || dashboard.settings.cloudinaryUploadPreset || '';
        }

        if (!cloudName || !uploadPreset) {
          res.status(400).json({
            error:
              'Please enter your Cloudinary Cloud Name and Unsigned Upload Preset in Shop Info & Policies first.',
          });
          return;
        }

        if (!/^[a-zA-Z0-9_-]+$/.test(cloudName)) {
          res.status(400).json({
            error: `Cloudinary Cloud Name "${cloudName}" is not valid (no dots or spaces allowed). Copy your exact "Cloud name" from Cloudinary Dashboard → Product Environment Credentials.`,
          });
          return;
        }

        const formData = new FormData();
        formData.append('file', new Blob([new Uint8Array(buffer)], { type: mimeType }), fileName);
        formData.append('upload_preset', uploadPreset);

        const cloudRes = await fetch(
          `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/${resourceType}/upload`,
          { method: 'POST', body: formData },
        );

        const contentType = cloudRes.headers.get('content-type') || '';
        if (!contentType.includes('application/json')) {
          if (cloudRes.status === 404) {
            res.status(400).json({
              error: `Cloudinary could not find Cloud Name "${cloudName}". Copy the exact "Cloud name" from Cloudinary → Programmable Media → Dashboard.`,
            });
            return;
          }
          res.status(502).json({
            error: `Cloudinary returned an unexpected response (HTTP ${cloudRes.status}). Check your Cloud Name and Upload Preset.`,
          });
          return;
        }

        const data = (await cloudRes.json()) as {
          secure_url?: string;
          error?: { message?: string };
        };

        if (!cloudRes.ok || !data.secure_url) {
          res.status(400).json({
            error:
              data.error?.message ||
              'Cloudinary upload failed. Make sure your Upload Preset Signing Mode is set to Unsigned.',
          });
          return;
        }

        res.json({ secure_url: data.secure_url });
      } catch (error) {
        console.error('Cloudinary proxy upload error:', error);
        res.status(500).json({
          error: 'Upload failed while contacting Cloudinary. Please try again.',
        });
      }
    },
  );

  app.post('/api/owner/products', requireOwner, async (req, res) => {
    try {
      const created = await createOwnerProduct(req.body);
      res.status(201).json({ product: created });
    } catch (error) {
      if (error instanceof ValidationError) {
        res.status(400).json({ error: error.message });
        return;
      }
      res.status(500).json({ error: 'Failed to add outfit.' });
    }
  });

  app.patch('/api/owner/products/:id', requireOwner, async (req, res) => {
    const productId = Number(req.params.id);
    if (!Number.isInteger(productId) || productId <= 0) {
      res.status(400).json({ error: 'Invalid outfit ID.' });
      return;
    }
    try {
      const updated = await updateOwnerProduct(productId, req.body);
      res.json({ product: updated });
    } catch (error) {
      if (error instanceof ValidationError) {
        res.status(400).json({ error: error.message });
        return;
      }
      res.status(500).json({ error: 'Failed to update outfit.' });
    }
  });

  app.patch('/api/owner/products/:id/stock', requireOwner, async (req, res) => {
    const productId = Number(req.params.id);
    if (!Number.isInteger(productId) || productId <= 0) {
      res.status(400).json({ error: 'Invalid outfit ID.' });
      return;
    }
    try {
      const body = req.body ?? {};
      const updated = await adjustOwnerProductQuickStock(productId, {
        colorVariantId:
          typeof body.colorVariantId === 'string' ? body.colorVariantId : null,
        delta: body.delta !== undefined ? Number(body.delta) : undefined,
        markSoldOut: Boolean(body.markSoldOut),
      });
      res.json({ product: updated });
    } catch (error) {
      if (error instanceof ConflictError) {
        res.status(409).json({ error: error.message });
        return;
      }
      if (error instanceof ValidationError) {
        res.status(400).json({ error: error.message });
        return;
      }
      console.error('Quick stock update error:', error);
      res.status(500).json({ error: 'Failed to update stock.' });
    }
  });

  app.delete('/api/owner/products/:id', requireOwner, async (req, res) => {
    const productId = Number(req.params.id);
    if (!Number.isInteger(productId) || productId <= 0) {
      res.status(400).json({ error: 'Invalid outfit ID.' });
      return;
    }
    try {
      const result = await deleteOrArchiveOwnerProduct(productId);
      res.json(result);
    } catch {
      res.status(500).json({ error: 'Failed to remove outfit.' });
    }
  });

  app.patch('/api/owner/bookings/:id/status', requireOwner, async (req, res) => {
    const bookingId = Number(req.params.id);
    const nextStatus = req.body?.status;
    if (
      !Number.isInteger(bookingId) ||
      bookingId <= 0 ||
      !['Confirmed', 'Delivered / Received', 'Completed', 'Cancelled'].includes(
        nextStatus,
      )
    ) {
      res.status(400).json({ error: 'Invalid booking status update request.' });
      return;
    }

    try {
      const updated = await updateOwnerBookingStatus(bookingId, nextStatus);
      res.json({ booking: updated });
    } catch (error) {
      if (error instanceof ConflictError) {
        res.status(409).json({ error: error.message });
        return;
      }
      if (error instanceof ValidationError) {
        res.status(400).json({ error: error.message });
        return;
      }
      console.error('Owner booking status error:', error);
      res.status(500).json({ error: 'Failed to update booking status.' });
    }
  });

  app.put('/api/owner/settings', requireOwner, async (req, res) => {
    try {
      const updated = await updateOwnerSettings(req.body);
      res.json({ settings: updated });
    } catch (error) {
      if (error instanceof ValidationError) {
        res.status(400).json({ error: error.message });
        return;
      }
      res.status(500).json({ error: 'Failed to update shop settings.' });
    }
  });

  // Frontend Vite integration (dev) or static bundle serving (production)
  const isProd = process.env['NODE_ENV'] === 'production';
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexPath = path.join(distDir, 'index.html');
      if (fs.existsSync(indexPath)) {
        res.sendFile(indexPath);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  const port = Number(process.env['PORT']) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`Chandhamama Sarees & Dresses running on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
