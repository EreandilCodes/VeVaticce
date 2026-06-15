import express from 'express';
import { AuthMiddleware } from '../middleware/auth.js';
import db from '../database.js';
import { logger } from '../logger.js';

const router = express.Router();

router.get('/', async (req, res) => {
  try {
    const { type, category_id, is_active } = req.query;
    let sql = 'SELECT * FROM products WHERE 1=1';
    const params = [];
    if (type) { sql += ' AND type = ?'; params.push(type); }
    if (category_id) { sql += ' AND category_id = ?'; params.push(category_id); }
    if (is_active !== undefined) { sql += ' AND is_active = ?'; params.push(is_active === 'true' ? 1 : 0); }
    sql += ' ORDER BY is_featured DESC, created_at DESC';
    const products = await db.prepare(sql).all(...params);
    res.json(products);
  } catch (error) {
    logger.fromError('products_fetch', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/admin/all', AuthMiddleware.verifyToken, AuthMiddleware.adminOnly, async (req, res) => {
  try {
    const products = await db.prepare('SELECT * FROM products ORDER BY created_at DESC').all();
    res.json(products);
  } catch (error) {
    logger.fromError('products_admin_fetch', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/', AuthMiddleware.verifyToken, AuthMiddleware.adminOnly, async (req, res) => {
  try {
    const { type, category_id, title_cz, title_en, slug, description_cz, description_en, price_czk, stock_quantity, sku, image_url, gallery_json, delivery_type, is_active, is_featured } = req.body;
    const result = await db.prepare(
      'INSERT INTO products (type, category_id, title_cz, title_en, slug, description_cz, description_en, price_czk, stock_quantity, sku, image_url, gallery_json, delivery_type, is_active, is_featured) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
    ).run(type || 'other', category_id || null, title_cz, title_en, slug, description_cz || null, description_en || null, price_czk || 0, stock_quantity || 0, sku || null, image_url || null, JSON.stringify(gallery_json || []), delivery_type || 'physical', is_active ? 1 : 0, is_featured ? 1 : 0);
    const product = await db.prepare('SELECT * FROM products WHERE id = ?').get(result.lastInsertRowid);
    res.status(201).json({ message: 'Product created successfully', product });
  } catch (error) {
    logger.fromError('product_create', error);
    res.status(400).json({ error: 'Bad request' });
  }
});

router.put('/:id', AuthMiddleware.verifyToken, AuthMiddleware.adminOnly, async (req, res) => {
  try {
    const { type, category_id, title_cz, title_en, slug, description_cz, description_en, price_czk, stock_quantity, sku, image_url, gallery_json, delivery_type, is_active, is_featured } = req.body;
    await db.prepare(
      'UPDATE products SET type = ?, category_id = ?, title_cz = ?, title_en = ?, slug = ?, description_cz = ?, description_en = ?, price_czk = ?, stock_quantity = ?, sku = ?, image_url = ?, gallery_json = ?, delivery_type = ?, is_active = ?, is_featured = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?'
    ).run(type || 'other', category_id || null, title_cz, title_en, slug, description_cz || null, description_en || null, price_czk || 0, stock_quantity || 0, sku || null, image_url || null, JSON.stringify(gallery_json || []), delivery_type || 'physical', is_active ? 1 : 0, is_featured ? 1 : 0, req.params.id);
    const product = await db.prepare('SELECT * FROM products WHERE id = ?').get(req.params.id);
    res.json({ message: 'Product updated successfully', product });
  } catch (error) {
    logger.fromError('product_update', error);
    res.status(400).json({ error: 'Bad request' });
  }
});

router.delete('/:id', AuthMiddleware.verifyToken, AuthMiddleware.adminOnly, async (req, res) => {
  try {
    await db.prepare('DELETE FROM products WHERE id = ?').run(req.params.id);
    res.json({ message: 'Product deleted successfully' });
  } catch (error) {
    logger.fromError('product_delete', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
