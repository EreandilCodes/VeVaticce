import express from 'express';
import { AuthMiddleware } from '../middleware/auth.js';
import db from '../database.js';
import { logger } from '../logger.js';

const router = express.Router();

router.get('/', async (req, res) => {
  try {
    const categories = await db.prepare('SELECT * FROM categories WHERE is_active = TRUE ORDER BY display_order ASC').all();
    res.json(categories);
  } catch (error) {
    logger.fromError('categories_fetch', error);
    res.status(500).json({ error: 'Failed to fetch categories' });
  }
});

router.get('/admin/all', AuthMiddleware.verifyToken, AuthMiddleware.adminOnly, async (req, res) => {
  try {
    const categories = await db.prepare('SELECT * FROM categories ORDER BY display_order ASC').all();
    res.json(categories);
  } catch (error) {
    logger.fromError('categories_admin_fetch', error);
    res.status(500).json({ error: 'Failed to fetch categories' });
  }
});

router.post('/', AuthMiddleware.verifyToken, AuthMiddleware.adminOnly, async (req, res) => {
  try {
    const { parent_id, title_cz, title_en, slug, description_cz, description_en, image_url, display_order } = req.body;
    if (!title_cz || !title_en || !slug) {
      return res.status(400).json({ error: 'Title (CZ/EN) and slug are required' });
    }
    const result = await db.prepare(
      'INSERT INTO categories (parent_id, title_cz, title_en, slug, description_cz, description_en, image_url, display_order) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
    ).run(parent_id || null, title_cz, title_en, slug, description_cz || null, description_en || null, image_url || null, display_order || 0);
    const category = await db.prepare('SELECT * FROM categories WHERE id = ?').get(result.lastInsertRowid);
    res.status(201).json(category);
  } catch (error) {
    if (error.message && error.message.includes('UNIQUE constraint')) {
      return res.status(400).json({ error: 'Slug already exists' });
    }
    logger.fromError('category_create', error);
    res.status(500).json({ error: 'Failed to create category' });
  }
});

router.put('/:id', AuthMiddleware.verifyToken, AuthMiddleware.adminOnly, async (req, res) => {
  try {
    const { parent_id, title_cz, title_en, slug, description_cz, description_en, image_url, is_active, display_order } = req.body;
    await db.prepare(
      'UPDATE categories SET parent_id = ?, title_cz = ?, title_en = ?, slug = ?, description_cz = ?, description_en = ?, image_url = ?, is_active = ?, display_order = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?'
    ).run(parent_id || null, title_cz, title_en, slug, description_cz || null, description_en || null, image_url || null, is_active ? 1 : 0, display_order || 0, req.params.id);
    const category = await db.prepare('SELECT * FROM categories WHERE id = ?').get(req.params.id);
    res.json(category);
  } catch (error) {
    logger.fromError('category_update', error);
    res.status(500).json({ error: 'Failed to update category' });
  }
});

router.delete('/:id', AuthMiddleware.verifyToken, AuthMiddleware.adminOnly, async (req, res) => {
  try {
    await db.prepare('DELETE FROM categories WHERE id = ?').run(req.params.id);
    res.json({ message: 'Category deleted successfully' });
  } catch (error) {
    logger.fromError('category_delete', error);
    res.status(500).json({ error: 'Failed to delete category' });
  }
});

export default router;
