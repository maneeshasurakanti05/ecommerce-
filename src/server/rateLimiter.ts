import type { Request, Response, NextFunction } from 'express';

interface WindowBucket {
  timestamps: number[];
}

const ipBuckets = new Map<string, WindowBucket>();
const phoneBuckets = new Map<string, WindowBucket>();
const recentSignatures = new Map<string, number>();

function pruneBucket(timestamps: number[], cutoff: number): number[] {
  return timestamps.filter((ts) => ts > cutoff);
}

export function getClientIp(req: Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim().length > 0) {
    return forwarded.split(',')[0].trim();
  }
  return req.ip || req.socket.remoteAddress || 'unknown';
}

export function checkBookingRateLimit(
  ip: string,
  phone: string,
  signature: string,
): { allowed: true } | { allowed: false; retryAfterMinutes: number; reason: string } {
  const now = Date.now();
  const windowMs = 15 * 60 * 1000;
  const cutoff = now - windowMs;

  // Duplicate identical submission guard (2 minutes)
  const prevSigTime = recentSignatures.get(signature);
  if (prevSigTime && now - prevSigTime < 2 * 60 * 1000) {
    return {
      allowed: false,
      retryAfterMinutes: 2,
      reason: 'This booking was just submitted. Please check your booking number or wait 2 minutes.',
    };
  }

  const ipTimes = pruneBucket(ipBuckets.get(ip)?.timestamps || [], cutoff);
  if (ipTimes.length >= 3) {
    const waitMs = ipTimes[0] + windowMs - now;
    return {
      allowed: false,
      retryAfterMinutes: Math.max(1, Math.ceil(waitMs / 60000)),
      reason: 'Too many booking attempts from this connection. Please wait before trying again.',
    };
  }

  const phoneTimes = pruneBucket(phoneBuckets.get(phone)?.timestamps || [], cutoff);
  if (phoneTimes.length >= 2) {
    const waitMs = phoneTimes[0] + windowMs - now;
    return {
      allowed: false,
      retryAfterMinutes: Math.max(1, Math.ceil(waitMs / 60000)),
      reason: 'Too many recent bookings for this phone number. Please call our helpline for immediate assistance.',
    };
  }

  ipTimes.push(now);
  phoneTimes.push(now);
  ipBuckets.set(ip, { timestamps: ipTimes });
  phoneBuckets.set(phone, { timestamps: phoneTimes });
  recentSignatures.set(signature, now);

  return { allowed: true };
}

const trackIpBuckets = new Map<string, WindowBucket>();

export const trackBookingRateLimit = (
  req: Request,
  res: Response,
  next: NextFunction,
): void => {
  const ip = getClientIp(req);
  const now = Date.now();
  const windowMs = 10 * 60 * 1000;
  const cutoff = now - windowMs;
  const timestamps = pruneBucket(trackIpBuckets.get(ip)?.timestamps || [], cutoff);

  if (timestamps.length >= 20) {
    res.status(429).json({
      error: 'Too many tracking lookups. Please wait a few minutes and try again.',
    });
    return;
  }

  timestamps.push(now);
  trackIpBuckets.set(ip, { timestamps });
  next();
};

const reviewIpBuckets = new Map<string, WindowBucket>();

export const reviewSubmissionRateLimit = (
  req: Request,
  res: Response,
  next: NextFunction,
): void => {
  const ip = getClientIp(req);
  const now = Date.now();
  const windowMs = 15 * 60 * 1000;
  const cutoff = now - windowMs;
  const timestamps = pruneBucket(reviewIpBuckets.get(ip)?.timestamps || [], cutoff);

  if (timestamps.length >= 5) {
    res.status(429).json({
      error: 'Too many reviews submitted recently. Please wait a few minutes and try again.',
    });
    return;
  }

  timestamps.push(now);
  reviewIpBuckets.set(ip, { timestamps });
  next();
};

const wishlistIpBuckets = new Map<string, WindowBucket>();

export const wishlistActionRateLimit = (
  req: Request,
  res: Response,
  next: NextFunction,
): void => {
  const ip = getClientIp(req);
  const now = Date.now();
  const windowMs = 10 * 60 * 1000;
  const cutoff = now - windowMs;
  const timestamps = pruneBucket(wishlistIpBuckets.get(ip)?.timestamps || [], cutoff);

  if (timestamps.length >= 80) {
    res.status(429).json({
      error: 'Too many wishlist updates. Please wait a moment.',
    });
    return;
  }

  timestamps.push(now);
  wishlistIpBuckets.set(ip, { timestamps });
  next();
};

