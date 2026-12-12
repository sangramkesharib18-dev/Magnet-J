import type { Request, Response, NextFunction } from 'express';
import { adminAuth } from '../lib/firebase-admin.ts';
import { hashBridgeToken, verifySessionToken } from '../lib/crypto.ts';
import { findAccountByBridgeTokenHash } from '../db/queries.ts';

export interface VerifiedAuthUser {
  uid: string;
  email: string;
  name: string;
  provider: 'google' | 'email';
}

export interface AuthRequest extends Request {
  user?: VerifiedAuthUser;
}

export interface BridgeRequest extends Request {
  bridgeAccount?: {
    id: number;
    userId: number;
    accountNumber: string;
    server: string;
    currency: string;
  };
}

export async function verifyClientToken(token: string): Promise<VerifiedAuthUser | null> {
  if (!token) return null;

  if (token.startsWith('mj_')) {
    const session = verifySessionToken(token);
    if (!session) return null;
    return {
      uid: session.uid,
      email: session.email,
      name: session.name,
      provider: 'email',
    };
  }

  try {
    const decoded = await adminAuth.verifyIdToken(token);
    return {
      uid: decoded.uid,
      email: decoded.email ?? '',
      name: decoded.name || (decoded.email ? decoded.email.split('@')[0] : 'Trader'),
      provider: 'google',
    };
  } catch {
    return null;
  }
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
  const verified = await verifyClientToken(token);
  if (!verified) {
    res.status(401).json({ error: 'Unauthorized: Invalid or expired session' });
    return;
  }

  req.user = verified;
  next();
};

export const requireBridgeAuth = async (
  req: BridgeRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  const headerToken = req.headers['x-bridge-token'];
  const authHeader = req.headers.authorization;
  let rawToken = typeof headerToken === 'string' ? headerToken.trim() : '';

  if (!rawToken && authHeader && authHeader.startsWith('Bearer ')) {
    rawToken = authHeader.slice('Bearer '.length).trim();
  }

  if (!rawToken || !rawToken.startsWith('mt5_')) {
    res.status(401).json({ error: 'Unauthorized: Valid MT5 bridge token required' });
    return;
  }

  try {
    const tokenHash = hashBridgeToken(rawToken);
    const account = await findAccountByBridgeTokenHash(tokenHash);
    if (!account) {
      res.status(401).json({ error: 'Unauthorized: Unrecognized bridge token' });
      return;
    }
    req.bridgeAccount = account;
    next();
  } catch (error) {
    console.error('Bridge auth lookup failed:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};
