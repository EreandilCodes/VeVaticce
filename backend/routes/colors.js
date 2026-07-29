import express from 'express';
import { AuthMiddleware } from '../middleware/auth.js';
import db from '../database.js';
import { logger } from '../logger.js';

const router = express.Router();

router.get('/', async (req, res) => {
  try {
    const colors = await db.prepare('SELECT * FROM colors WHERE is_active = TRUE ORDER BY display_order ASC, name_cz ASC').all();
    res.json(colors);
  } catch (error) {
    logger.fromError('colors_fetch', error);
    res.status(500).json({ error: 'Failed to fetch colors' });
  }
});

router.get('/admin/all', AuthMiddleware.verifyToken, AuthMiddleware.adminOnly, async (req, res) => {
  try {
    const colors = await db.prepare('SELECT * FROM colors ORDER BY display_order ASC').all();
    res.json(colors);
  } catch (error) {
    logger.fromError('colors_admin_fetch', error);
    res.status(500).json({ error: 'Failed to fetch colors' });
  }
});

router.post('/', AuthMiddleware.verifyToken, AuthMiddleware.adminOnly, async (req, res) => {
  try {
    const { name_cz, name_en, slug, hex_code, display_order } = req.body;
    if (!name_cz || !slug) return res.status(400).json({ error: 'Czech name and slug are required' });
    const result = await db.prepare(
      'INSERT INTO colors (name_cz, name_en, slug, hex_code, display_order) VALUES (?, ?, ?, ?, ?)'
    ).run(name_cz, name_en || '', slug, hex_code || null, display_order || 0);
    const color = await db.prepare('SELECT * FROM colors WHERE id = ?').get(result.lastInsertRowid);
    res.status(201).json(color);
  } catch (error) {
    if (error.message && error.message.includes('UNIQUE constraint')) {
      return res.status(400).json({ error: 'Slug already exists' });
    }
    logger.fromError('color_create', error);
    res.status(500).json({ error: 'Failed to create color' });
  }
});

router.put('/:id', AuthMiddleware.verifyToken, AuthMiddleware.adminOnly, async (req, res) => {
  try {
    const { name_cz, name_en, slug, hex_code, is_active, display_order } = req.body;
    await db.prepare(
      'UPDATE colors SET name_cz = ?, name_en = ?, slug = ?, hex_code = ?, is_active = ?, display_order = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?'
    ).run(name_cz, name_en, slug, hex_code || null, is_active ? 1 : 0, display_order || 0, req.params.id);
    const color = await db.prepare('SELECT * FROM colors WHERE id = ?').get(req.params.id);
    res.json(color);
  } catch (error) {
    logger.fromError('color_update', error);
    res.status(500).json({ error: 'Failed to update color' });
  }
});

router.delete('/:id', AuthMiddleware.verifyToken, AuthMiddleware.adminOnly, async (req, res) => {
  try {
    await db.prepare('DELETE FROM product_colors WHERE color_id = ?').run(req.params.id);
    await db.prepare('DELETE FROM colors WHERE id = ?').run(req.params.id);
    res.json({ message: 'Color deleted successfully' });
  } catch (error) {
    logger.fromError('color_delete', error);
    res.status(500).json({ error: 'Failed to delete color' });
  }
});

export default router;
