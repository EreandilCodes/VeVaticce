import jwt from 'jsonwebtoken';
import { logger, setRequestUserId } from '../logger.js';

const WEAK_DEFAULT = 'vevaticce-dev-secret-change-in-production';
const JWT_SECRET = process.env.JWT_SECRET || WEAK_DEFAULT;
if (JWT_SECRET === WEAK_DEFAULT && process.env.NODE_ENV === 'production') {
  logger.fatal('jwt_weak_secret', { message: 'JWT_SECRET is the insecure default. Set a strong secret before deploying.' });
  process.exit(1);
}

export class AuthMiddleware {
  static verifyToken(req, res, next) {
    const token = req.headers.authorization?.replace(/^bearer\s+/i, '').trim() || '';

    if (!token) {
      logger.debug('auth_rejected', { reason: 'no_token', url: req.originalUrl });
      return res.status(401).json({ error: 'Authentication required' });
    }

    try {
      const decoded = jwt.verify(token, JWT_SECRET);
      req.user = decoded;
      setRequestUserId(decoded.id);
      next();
    } catch (error) {
      const reason = error.name === 'TokenExpiredError' ? 'token_expired' : 'token_invalid';
      logger.debug('auth_rejected', { reason, url: req.originalUrl });
      return res.status(401).json({ error: 'Invalid token' });
    }
  }

  static adminOnly(req, res, next) {
    if (!req.user) return res.status(401).json({ error: 'Authentication required' });
    if (!['admin', 'dev', 'superadmin'].includes(req.user.role)) {
      logger.warn('auth_forbidden', { user_id: req.user.id, role: req.user.role, required: 'admin', url: req.originalUrl });
      return res.status(403).json({ error: 'Admin access required' });
    }
    next();
  }

  static devOrAdminOnly(req, res, next) {
    if (!req.user) return res.status(401).json({ error: 'Authentication required' });
    if (!['admin', 'dev', 'superadmin'].includes(req.user.role)) {
      logger.warn('auth_forbidden', { user_id: req.user.id, role: req.user.role, required: 'admin_or_dev', url: req.originalUrl });
      return res.status(403).json({ error: 'Admin or DEV access required' });
    }
    next();
  }

  static userOnly(req, res, next) {
    if (!req.user) return res.status(401).json({ error: 'Authentication required' });
    if (req.user.role !== 'user') return res.status(403).json({ error: 'User access required' });
    next();
  }

  static devOnly(req, res, next) {
    if (!req.user) return res.status(401).json({ error: 'Authentication required' });
    if (req.user.role !== 'dev') {
      logger.warn('auth_forbidden', { user_id: req.user.id, role: req.user.role, required: 'dev', url: req.originalUrl });
      return res.status(403).json({ error: 'DEV access required' });
    }
    next();
  }
}
