import type { Request, Response, NextFunction } from 'express';
import type { DecodedIdToken } from 'firebase-admin/auth';
import { adminAuth } from '../lib/firebase-admin.ts';

export interface AuthRequest extends Request {
  user?: DecodedIdToken;
}

const DEFAULT_OWNER_EMAIL = 'maneeshasurakanti08@gmail.com';

export function getAllowedOwnerEmails(): string[] {
  const raw = process.env['OWNER_EMAIL'] || DEFAULT_OWNER_EMAIL;
  return raw
    .split(',')
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean);
}

export function isAuthorizedOwnerToken(user: DecodedIdToken | undefined): boolean {
  if (!user || !user.email || user.email_verified !== true) {
    return false;
  }
  const allowed = getAllowedOwnerEmails();
  return allowed.includes(user.email.trim().toLowerCase());
}

export const requireAuth = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Unauthorized: Missing token' });
    return;
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    res.status(401).json({ error: 'Unauthorized: Empty token' });
    return;
  }

  try {
    req.user = await adminAuth.verifyIdToken(token);
    next();
    return;
  } catch (error) {
    console.error('Error verifying Firebase ID token:', error);
    res.status(401).json({ error: 'Unauthorized: Invalid token' });
    return;
  }
};

export const requireOwner = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  await requireAuth(req, res, () => {
    if (!isAuthorizedOwnerToken(req.user)) {
      res.status(403).json({
        error: 'Forbidden: Only the authorized store owner can access Owner Studio.',
      });
      return;
    }
    next();
  });
};
