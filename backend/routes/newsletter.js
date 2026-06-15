import express from 'express';
import crypto from 'crypto';
import rateLimit from 'express-rate-limit';
import db from '../database.js';
import { logger } from '../logger.js';

const router = express.Router();

const subscribeLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 3,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many subscription attempts. Please try again later.' },
  skip: () => process.env.NODE_ENV === 'test',
});

function generateSecureToken() {
  return crypto.randomBytes(32).toString('hex');
}

router.post('/subscribe', subscribeLimiter, async (req, res) => {
  try {
    const { email, language = 'cz', consent } = req.body;
    if (!email || !email.match(/^[^\s@]+@[^\s@]+\.[^\s@]+$/)) return res.status(400).json({ error: 'Valid email is required' });

    const existing = await db.prepare('SELECT * FROM newsletter_subscriptions WHERE email = ?').get(email);
    const token = generateSecureToken();
    const tokenExpires = new Date(Date.now() + 10 * 60 * 1000).toISOString();

    if (existing) {
      await db.prepare(
        'UPDATE newsletter_subscriptions SET status = ?, double_opt_in_token = ?, token_expires_at = ?, language = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?'
      ).run('pending', token, tokenExpires, language, existing.id);
      return res.json({ message: 'Confirmation email sent', token });
    }

    await db.prepare(
      'INSERT INTO newsletter_subscriptions (email, status, language, consent_source, double_opt_in_token, token_expires_at) VALUES (?, ?, ?, ?, ?, ?)'
    ).run(email, 'pending', language, 'public_web', token, tokenExpires);

    res.json({ message: 'Subscription initiated', token });
  } catch (error) {
    logger.fromError('newsletter_subscribe', error);
    res.status(500).json({ error: 'Subscription failed' });
  }
});

router.post('/confirm', async (req, res) => {
  try {
    const { token } = req.body;
    if (!token) return res.status(400).json({ error: 'Token is required' });

    const subscription = await db.prepare('SELECT * FROM newsletter_subscriptions WHERE double_opt_in_token = ?').get(token);
    if (!subscription) return res.status(400).json({ error: 'Invalid or expired token' });

    await db.prepare(
      'UPDATE newsletter_subscriptions SET status = ?, confirmed_at = CURRENT_TIMESTAMP, double_opt_in_token = NULL, token_expires_at = NULL, updated_at = CURRENT_TIMESTAMP WHERE id = ?'
    ).run('subscribed', subscription.id);

    res.json({ message: 'Subscription confirmed successfully' });
  } catch (error) {
    logger.fromError('newsletter_confirm', error);
    res.status(500).json({ error: 'Confirmation failed' });
  }
});

router.get('/subscribers', async (req, res) => {
  try {
    const subscribers = await db.prepare('SELECT * FROM newsletter_subscriptions ORDER BY created_at DESC').all();
    res.json(subscribers);
  } catch (error) {
    logger.fromError('newsletter_fetch', error);
    res.status(500).json({ error: 'Failed to fetch subscribers' });
  }
});

export default router;
