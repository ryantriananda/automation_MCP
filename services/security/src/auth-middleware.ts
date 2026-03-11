import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { User, UserRole, Permission } from '@ai-test/shared';

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key';

// ============================================
// AUTHENTICATION
// ============================================

export interface AuthRequest extends Request {
  user?: User;
  apiKey?: string;
}

export function authenticate(req: AuthRequest, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  const apiKey = req.headers['x-api-key'] as string;

  if (apiKey) {
    // API Key authentication
    req.apiKey = apiKey;
    next();
    return;
  }

  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.substring(7);
    try {
      const decoded = jwt.verify(token, JWT_SECRET) as any;
      req.user = decoded as User;
      next();
    } catch (error) {
      res.status(401).json({ error: 'Invalid token' });
    }
    return;
  }

  res.status(401).json({ error: 'Authentication required' });
}

// ============================================
// AUTHORIZATION (RBAC)
// ============================================

const rolePermissions: Record<UserRole, Permission[]> = {
  admin: [
    'scenario:create', 'scenario:read', 'scenario:update', 'scenario:delete',
    'execution:run', 'execution:read', 'execution:cancel',
    'suite:create', 'suite:manage',
    'bug:manage',
    'user:manage', 'settings:manage',
  ],
  manager: [
    'scenario:create', 'scenario:read', 'scenario:update',
    'execution:run', 'execution:read', 'execution:cancel',
    'suite:create', 'suite:manage',
    'bug:manage',
  ],
  qa: [
    'scenario:create', 'scenario:read', 'scenario:update',
    'execution:run', 'execution:read',
    'suite:create',
    'bug:manage',
  ],
  developer: [
    'scenario:read', 'scenario:update',
    'execution:run', 'execution:read',
  ],
  viewer: [
    'scenario:read',
    'execution:read',
  ],
};

export function authorize(...permissions: Permission[]) {
  return (req: AuthRequest, res: Response, next: NextFunction): void => {
    // API Key bypasses permission check
    if (req.apiKey) {
      next();
      return;
    }

    if (!req.user) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }

    const userPermissions = rolePermissions[req.user.role];
    const hasPermission = permissions.every(p => userPermissions.includes(p));

    if (!hasPermission) {
      res.status(403).json({ error: 'Insufficient permissions' });
      return;
    }

    next();
  };
}

// ============================================
// RATE LIMITING
// ============================================

const rateLimitStore = new Map<string, { count: number; resetTime: number }>();

export function rateLimit(
  maxRequests: number,
  windowMs: number
): (req: Request, res: Response, next: NextFunction) => void {
  return (req: Request, res: Response, next: NextFunction): void => {
    const key = req.ip || 'unknown';
    const now = Date.now();
    const resetTime = now + windowMs;

    const record = rateLimitStore.get(key);
    if (!record || now > record.resetTime) {
      rateLimitStore.set(key, { count: 1, resetTime });
    } else {
      record.count++;
      if (record.count > maxRequests) {
        res.status(429).json({
          error: 'Too many requests',
          retryAfter: Math.ceil((record.resetTime - now) / 1000),
        });
        return;
      }
    }

    next();
  };
}

// ============================================
// API KEY VALIDATION
// ============================================

const validApiKeys = new Map<string, { permissions: Permission[]; expiresAt?: Date }>();

export function validateApiKey(apiKey: string): { valid: boolean; permissions: Permission[] } {
  const keyData = validApiKeys.get(apiKey);
  
  if (!keyData) {
    return { valid: false, permissions: [] };
  }

  if (keyData.expiresAt && keyData.expiresAt < new Date()) {
    validApiKeys.delete(apiKey);
    return { valid: false, permissions: [] };
  }

  return { valid: true, permissions: keyData.permissions };
}

export function createApiKey(
  name: string,
  permissions: Permission[],
  expiresAt?: Date
): string {
  const apiKey = `ak_${Date.now()}_${Math.random().toString(36).substring(2)}`;
  validApiKeys.set(apiKey, { permissions, expiresAt });
  return apiKey;
}

// ============================================
// JWT UTILITIES
// ============================================

export function generateToken(user: User): string {
  return jwt.sign(
    {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      permissions: rolePermissions[user.role],
    },
    JWT_SECRET,
    { expiresIn: '24h' }
  );
}

export function verifyToken(token: string): User | null {
  try {
    const decoded = jwt.verify(token, JWT_SECRET) as any;
    return decoded as User;
  } catch {
    return null;
  }
}

// ============================================
// INPUT VALIDATION
// ============================================

export function sanitizeInput(input: string): string {
  return input
    .replace(/[<>]/g, '')
    .replace(/javascript:/gi, '')
    .replace(/on\w+=/gi, '')
    .trim();
}

export function validateUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return ['http:', 'https:'].includes(parsed.protocol);
  } catch {
    return false;
  }
}

export function sanitizeScenarioInput(input: any): any {
  if (typeof input === 'string') {
    return sanitizeInput(input);
  }
  
  if (Array.isArray(input)) {
    return input.map(sanitizeScenarioInput);
  }
  
  if (typeof input === 'object' && input !== null) {
    const sanitized: any = {};
    for (const [key, value] of Object.entries(input)) {
      sanitized[sanitizeInput(key)] = sanitizeScenarioInput(value);
    }
    return sanitized;
  }
  
  return input;
}