import express from 'express';
import { AuthMiddleware } from '../middleware/auth.js';
import db from '../database.js';
import { logger } from '../logger.js';

const router = express.Router();

router.get('/', async (req, res) => {
  try {
    const types = await db.prepare('SELECT * FROM product_types WHERE is_active = TRUE ORDER BY display_order ASC, name_cz ASC').all();
    res.json(types);
  } catch (error) {
    logger.fromError('product_types_fetch', error);
    res.status(500).json({ error: 'Failed to fetch product types' });
  }
});

router.get('/admin/all', AuthMiddleware.verifyToken, AuthMiddleware.adminOnly, async (req, res) => {
  try {
    const types = await db.prepare('SELECT * FROM product_types ORDER BY display_order ASC').all();
    res.json(types);
  } catch (error) {
    logger.fromError('product_types_admin_fetch', error);
    res.status(500).json({ error: 'Failed to fetch product types' });
  }
});

router.post('/', AuthMiddleware.verifyToken, AuthMiddleware.adminOnly, async (req, res) => {
  try {
    const { name_cz, name_en, slug, display_order } = req.body;
    if (!name_cz || !slug) return res.status(400).json({ error: 'Czech name and slug are required' });
    const result = await db.prepare(
      'INSERT INTO product_types (name_cz, name_en, slug, display_order) VALUES (?, ?, ?, ?)'
    ).run(name_cz, name_en || '', slug, display_order || 0);
    const type = await db.prepare('SELECT * FROM product_types WHERE id = ?').get(result.lastInsertRowid);
    res.status(201).json(type);
  } catch (error) {
    if (error.message && error.message.includes('UNIQUE constraint')) {
      return res.status(400).json({ error: 'Slug already exists' });
    }
    logger.fromError('product_type_create', error);
    res.status(500).json({ error: 'Failed to create product type' });
  }
});

router.put('/:id', AuthMiddleware.verifyToken, AuthMiddleware.adminOnly, async (req, res) => {
  try {
    const { name_cz, name_en, slug, is_active, display_order } = req.body;
    await db.prepare(
      'UPDATE product_types SET name_cz = ?, name_en = ?, slug = ?, is_active = ?, display_order = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?'
    ).run(name_cz, name_en || '', slug, is_active ? 1 : 0, display_order || 0, req.params.id);
    const type = await db.prepare('SELECT * FROM product_types WHERE id = ?').get(req.params.id);
    res.json(type);
  } catch (error) {
    logger.fromError('product_type_update', error);
    res.status(500).json({ error: 'Failed to update product type' });
  }
});

router.delete('/:id', AuthMiddleware.verifyToken, AuthMiddleware.adminOnly, async (req, res) => {
  try {
    const productsUsing = await db.prepare('SELECT COUNT(*) as count FROM products WHERE product_type_id = ?').get(req.params.id);
    if (productsUsing.count > 0) {
      return res.status(400).json({ error: 'Cannot delete: type is in use by products' });
    }
    await db.prepare('DELETE FROM product_types WHERE id = ?').run(req.params.id);
    res.json({ message: 'Product type deleted successfully' });
  } catch (error) {
    logger.fromError('product_type_delete', error);
    res.status(500).json({ error: 'Failed to delete product type' });
  }
});

export default router;