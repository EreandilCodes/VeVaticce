import express from 'express';
import db from '../database.js';
import { AuthMiddleware } from '../middleware/auth.js';
import { logger } from '../logger.js';

const router = express.Router();

router.get('/', AuthMiddleware.verifyToken, AuthMiddleware.adminOnly, async (req, res) => {
  try {
    const users = await db.prepare('SELECT id, email, first_name, last_name, role, is_verified, status, created_at FROM users ORDER BY created_at DESC').all();
    res.json(users);
  } catch (error) {
    logger.fromError('users_fetch', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/me', AuthMiddleware.verifyToken, async (req, res) => {
  try {
    const user = await db.prepare('SELECT id, email, first_name, last_name, role, is_verified, status, created_at FROM users WHERE id = ?').get(req.user.id);
    if (!user) return res.status(404).json({ error: 'User not found' });
    res.json(user);
  } catch (error) {
    logger.fromError('me_fetch', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.put('/me', AuthMiddleware.verifyToken, async (req, res) => {
  try {
    const { first_name, last_name } = req.body;
    if (!first_name || !last_name) {
      return res.status(400).json({ error: 'First name and last name are required' });
    }
    await db.prepare('UPDATE users SET first_name = ?, last_name = ? WHERE id = ?').run(first_name, last_name, req.user.id);
    const user = await db.prepare('SELECT id, email, first_name, last_name, role, is_verified FROM users WHERE id = ?').get(req.user.id);
    res.json({ message: 'Profile updated successfully', user });
  } catch (error) {
    logger.fromError('me_update', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.put('/:id/role', AuthMiddleware.verifyToken, AuthMiddleware.adminOnly, async (req, res) => {
  try {
    const { id } = req.params;
    const { role } = req.body;
    if (!role || !['user', 'admin', 'dev'].includes(role)) {
      return res.status(400).json({ error: 'Invalid role. Must be user, admin, or dev' });
    }
    const target = await db.prepare('SELECT role FROM users WHERE id = ?').get(id);
    if (target && target.role === 'superadmin') {
      return res.status(403).json({ error: 'Cannot change superadmin role' });
    }
    await db.prepare('UPDATE users SET role = ? WHERE id = ?').run(role, id);
    const user = await db.prepare('SELECT id, email, first_name, last_name, role, is_verified FROM users WHERE id = ?').get(id);
    res.json({ message: 'User role updated successfully', user });
  } catch (error) {
    logger.fromError('role_update', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.delete('/:id', AuthMiddleware.verifyToken, AuthMiddleware.adminOnly, async (req, res) => {
  try {
    const { id } = req.params;
    const target = await db.prepare('SELECT role FROM users WHERE id = ?').get(id);
    if (target && target.role === 'superadmin') {
      return res.status(403).json({ error: 'Cannot delete superadmin' });
    }
    await db.prepare('DELETE FROM users WHERE id = ?').run(id);
    res.json({ message: 'User deleted successfully' });
  } catch (error) {
    logger.fromError('user_delete', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
