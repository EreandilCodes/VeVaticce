import express from 'express';
import { AuthMiddleware } from '../middleware/auth.js';
import db from '../database.js';
import { logger } from '../logger.js';

const router = express.Router();

function isValidHref(href) {
  const normalized = href.trim().toLowerCase().replace(/\s+/g, '');
  return !normalized.startsWith('javascript:') && !normalized.startsWith('data:');
}

router.get('/', async (req, res) => {
  try {
    const items = await db.prepare('SELECT * FROM menu_items WHERE is_active = TRUE ORDER BY display_order ASC').all();
    res.json(items);
  } catch (error) {
    logger.fromError('menu_fetch', error);
    res.status(500).json({ error: 'Failed to fetch menu items' });
  }
});

router.get('/admin/all', AuthMiddleware.verifyToken, AuthMiddleware.adminOnly, async (req, res) => {
  try {
    const items = await db.prepare('SELECT * FROM menu_items ORDER BY display_order ASC').all();
    res.json(items);
  } catch (error) {
    logger.fromError('menu_admin_fetch', error);
    res.status(500).json({ error: 'Failed to fetch menu items' });
  }
});

router.post('/', AuthMiddleware.verifyToken, AuthMiddleware.adminOnly, async (req, res) => {
  try {
    const { menu_key, label_cz, label_en, href, icon, display_order, is_active, show_when_logged_in } = req.body;
    if (!menu_key || !label_cz || !label_en || !href) return res.status(400).json({ error: 'Menu key, labels (CZ/EN) and href are required' });
    if (!isValidHref(href)) return res.status(400).json({ error: 'Invalid href value' });
    const result = await db.prepare(
      'INSERT INTO menu_items (menu_key, label_cz, label_en, href, icon, display_order, is_active, show_when_logged_in) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
    ).run(menu_key, label_cz, label_en, href, icon || null, display_order || 999, is_active ? 1 : 0, show_when_logged_in === undefined ? null : (show_when_logged_in ? 1 : 0));
    const item = await db.prepare('SELECT * FROM menu_items WHERE id = ?').get(result.lastInsertRowid);
    res.status(201).json(item);
  } catch (error) {
    if (error.message && error.message.includes('UNIQUE constraint')) return res.status(400).json({ error: 'Menu key already exists' });
    logger.fromError('menu_create', error);
    res.status(500).json({ error: 'Failed to create menu item' });
  }
});

router.put('/reorder-batch', AuthMiddleware.verifyToken, AuthMiddleware.adminOnly, async (req, res) => {
  try {
    const { items } = req.body;
    if (!Array.isArray(items) || items.length === 0) return res.status(400).json({ error: 'items array required' });
    const stmt = db.prepare('UPDATE menu_items SET display_order = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?');
    for (const item of items) {
      stmt.run(item.display_order, item.id);
    }
    res.json({ message: 'Menu order saved successfully' });
  } catch (error) {
    logger.fromError('menu_reorder', error);
    res.status(500).json({ error: 'Failed to reorder menu items' });
  }
});

router.put('/:id', AuthMiddleware.verifyToken, AuthMiddleware.adminOnly, async (req, res) => {
  try {
    const { menu_key, label_cz, label_en, href, icon, display_order, is_active, show_when_logged_in } = req.body;
    if (!isValidHref(href)) return res.status(400).json({ error: 'Invalid href value' });
    await db.prepare(
      'UPDATE menu_items SET menu_key = ?, label_cz = ?, label_en = ?, href = ?, icon = ?, display_order = ?, is_active = ?, show_when_logged_in = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?'
    ).run(menu_key, label_cz, label_en, href, icon || null, display_order || 0, is_active ? 1 : 0, show_when_logged_in === undefined ? null : (show_when_logged_in ? 1 : 0), req.params.id);
    const item = await db.prepare('SELECT * FROM menu_items WHERE id = ?').get(req.params.id);
    res.json(item);
  } catch (error) {
    logger.fromError('menu_update', error);
    res.status(500).json({ error: 'Failed to update menu item' });
  }
});

router.delete('/:id', AuthMiddleware.verifyToken, AuthMiddleware.adminOnly, async (req, res) => {
  try {
    await db.prepare('DELETE FROM menu_items WHERE id = ?').run(req.params.id);
    res.json({ message: 'Menu item deleted successfully' });
  } catch (error) {
    logger.fromError('menu_delete', error);
    res.status(500).json({ error: 'Failed to delete menu item' });
  }
});

export default router;
