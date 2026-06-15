import express from 'express';
import { AuthMiddleware } from '../middleware/auth.js';
import db from '../database.js';
import { logger } from '../logger.js';

const router = express.Router();

router.get('/', async (req, res) => {
  try {
    const { set_id } = req.query;
    let sql = 'SELECT v.*, c.name_cz as color_name_cz, c.name_en as color_name_en, c.hex_code FROM set_variants v LEFT JOIN colors c ON v.color_id = c.id WHERE 1=1';
    const params = [];
    if (set_id) { sql += ' AND v.set_id = ?'; params.push(set_id); }
    sql += ' ORDER BY v.created_at DESC';
    const variants = await db.prepare(sql).all(...params);
    res.json(variants);
  } catch (error) {
    logger.fromError('variants_fetch', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/admin/all', AuthMiddleware.verifyToken, AuthMiddleware.adminOnly, async (req, res) => {
  try {
    const variants = await db.prepare('SELECT v.*, c.name_cz as color_name_cz, c.name_en as color_name_en, c.hex_code FROM set_variants v LEFT JOIN colors c ON v.color_id = c.id ORDER BY v.created_at DESC').all();
    res.json(variants);
  } catch (error) {
    logger.fromError('variants_admin_fetch', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/', AuthMiddleware.verifyToken, AuthMiddleware.adminOnly, async (req, res) => {
  try {
    const { set_id, color_id, variant_name_cz, variant_name_en, sku, price_czk, stock_quantity, image_url, is_active } = req.body;
    if (!set_id) return res.status(400).json({ error: 'Set ID is required' });
    const result = await db.prepare(
      'INSERT INTO set_variants (set_id, color_id, variant_name_cz, variant_name_en, sku, price_czk, stock_quantity, image_url, is_active) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
    ).run(set_id, color_id || null, variant_name_cz || null, variant_name_en || null, sku || null, price_czk || 0, stock_quantity || 0, image_url || null, is_active ? 1 : 0);
    const variant = await db.prepare('SELECT * FROM set_variants WHERE id = ?').get(result.lastInsertRowid);
    res.status(201).json({ message: 'Variant created successfully', variant });
  } catch (error) {
    logger.fromError('variant_create', error);
    res.status(400).json({ error: 'Bad request' });
  }
});

router.put('/:id', AuthMiddleware.verifyToken, AuthMiddleware.adminOnly, async (req, res) => {
  try {
    const { set_id, color_id, variant_name_cz, variant_name_en, sku, price_czk, stock_quantity, image_url, is_active } = req.body;
    await db.prepare(
      'UPDATE set_variants SET set_id = ?, color_id = ?, variant_name_cz = ?, variant_name_en = ?, sku = ?, price_czk = ?, stock_quantity = ?, image_url = ?, is_active = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?'
    ).run(set_id, color_id || null, variant_name_cz || null, variant_name_en || null, sku || null, price_czk || 0, stock_quantity || 0, image_url || null, is_active ? 1 : 0, req.params.id);
    const variant = await db.prepare('SELECT * FROM set_variants WHERE id = ?').get(req.params.id);
    res.json({ message: 'Variant updated successfully', variant });
  } catch (error) {
    logger.fromError('variant_update', error);
    res.status(400).json({ error: 'Bad request' });
  }
});

router.delete('/:id', AuthMiddleware.verifyToken, AuthMiddleware.adminOnly, async (req, res) => {
  try {
    await db.prepare('DELETE FROM set_variants WHERE id = ?').run(req.params.id);
    res.json({ message: 'Variant deleted successfully' });
  } catch (error) {
    logger.fromError('variant_delete', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
