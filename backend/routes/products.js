import express from 'express';
import { AuthMiddleware } from '../middleware/auth.js';
import db from '../database.js';
import { logger } from '../logger.js';

const router = express.Router();

router.get('/', async (req, res) => {
  try {
    const { type, product_type_id, category_id, is_active, search, slug } = req.query;
    let sql = 'SELECT p.* FROM products p WHERE 1=1';
    const params = [];
    if (type) { sql += ' AND p.type = ?'; params.push(type); }
    if (product_type_id) { sql += ' AND p.product_type_id = ?'; params.push(product_type_id); }
    if (category_id) { sql += ' AND p.category_id = ?'; params.push(category_id); }
    if (is_active !== undefined) { sql += ' AND p.is_active = ?'; params.push(is_active === 'true' ? 1 : 0); }
    if (search) { sql += ' AND (p.title_cz LIKE ? OR p.title_en LIKE ?)'; params.push(`%${search}%`, `%${search}%`); }
    if (slug) { sql += ' AND p.slug = ?'; params.push(slug); }
    sql += ' ORDER BY p.is_featured DESC, p.created_at DESC';
    const products = await db.prepare(sql).all(...params);
    res.json(products);
  } catch (error) {
    logger.fromError('products_fetch', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/admin/all', AuthMiddleware.verifyToken, AuthMiddleware.adminOnly, async (req, res) => {
  try {
    const { product_type_id } = req.query;
    let sql = 'SELECT p.* FROM products p';
    const params = [];
    if (product_type_id) { sql += ' WHERE p.product_type_id = ?'; params.push(product_type_id); }
    sql += ' ORDER BY p.created_at DESC';
    const products = await db.prepare(sql).all(...params);
    res.json(products);
  } catch (error) {
    logger.fromError('products_admin_fetch', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

async function resolveProductTypeId(type, product_type_id) {
  if (product_type_id) return { product_type_id, type: null };
  if (type) {
    const pt = await db.prepare('SELECT id, slug FROM product_types WHERE slug = ?').get(type);
    if (pt) return { product_type_id: pt.id, type: pt.slug };
    return { product_type_id: null, type: type || 'other' };
  }
  return { product_type_id: null, type: 'other' };
}

router.post('/', AuthMiddleware.verifyToken, AuthMiddleware.adminOnly, async (req, res) => {
  try {
    const { type, product_type_id, category_id, title_cz, title_en, slug, description_cz, description_en, price_czk, stock_quantity, sku, image_url, gallery_json, delivery_type, is_active, is_featured, color_ids } = req.body;
    const generatedSlug = slug || (title_cz && title_cz.replace(/[áäčďéěëíïňóöřšťúůüýž]/g, c => ({'á':'a','ä':'a','č':'c','ď':'d','é':'e','ě':'e','ë':'e','í':'i','ï':'i','ň':'n','ó':'o','ö':'o','ř':'r','š':'s','ť':'t','ú':'u','ů':'u','ü':'u','ý':'y','ž':'z'})[c]).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')) || 'product-' + Date.now();
    const resolved = await resolveProductTypeId(type, product_type_id);
    const result = await db.prepare(
      'INSERT INTO products (type, product_type_id, category_id, title_cz, title_en, slug, description_cz, description_en, price_czk, stock_quantity, sku, image_url, gallery_json, delivery_type, is_active, is_featured) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
    ).run(resolved.type, resolved.product_type_id, category_id || null, title_cz, title_en || '', generatedSlug, description_cz || null, description_en || null, price_czk || 0, stock_quantity || 0, sku || null, image_url || null, JSON.stringify(gallery_json || []), delivery_type || 'physical', is_active ? 1 : 0, is_featured ? 1 : 0);
    const productId = result.lastInsertRowid;
    if (color_ids && Array.isArray(color_ids) && color_ids.length > 0) {
      const insertColor = db.prepare('INSERT OR IGNORE INTO product_colors (product_id, color_id) VALUES (?, ?)');
      for (const colorId of color_ids) {
        await insertColor.run(productId, colorId);
      }
    }
    const product = await db.prepare('SELECT * FROM products WHERE id = ?').get(productId);
    const colors = await db.prepare('SELECT c.* FROM colors c JOIN product_colors pc ON c.id = pc.color_id WHERE pc.product_id = ?').all(productId);
    res.status(201).json({ message: 'Product created successfully', product, colors });
  } catch (error) {
    logger.fromError('product_create', error);
    res.status(400).json({ error: 'Bad request' });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const product = await db.prepare('SELECT * FROM products WHERE id = ?').get(req.params.id);
    if (!product) return res.status(404).json({ error: 'Product not found' });
    const colors = await db.prepare('SELECT c.* FROM colors c JOIN product_colors pc ON c.id = pc.color_id WHERE pc.product_id = ?').all(req.params.id);
    res.json({ ...product, colors });
  } catch (error) {
    logger.fromError('product_fetch', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.put('/:id', AuthMiddleware.verifyToken, AuthMiddleware.adminOnly, async (req, res) => {
  try {
    const { type, product_type_id, category_id, title_cz, title_en, slug, description_cz, description_en, price_czk, stock_quantity, sku, image_url, gallery_json, delivery_type, is_active, is_featured, color_ids } = req.body;
    const generatedSlug = slug || (title_cz && title_cz.replace(/[áäčďéěëíïňóöřšťúůüýž]/g, c => ({'á':'a','ä':'a','č':'c','ď':'d','é':'e','ě':'e','ë':'e','í':'i','ï':'i','ň':'n','ó':'o','ö':'o','ř':'r','š':'s','ť':'t','ú':'u','ů':'u','ü':'u','ý':'y','ž':'z'})[c]).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')) || 'product-' + Date.now();
    const resolved = await resolveProductTypeId(type, product_type_id);
    await db.prepare(
      'UPDATE products SET type = ?, product_type_id = ?, category_id = ?, title_cz = ?, title_en = ?, slug = ?, description_cz = ?, description_en = ?, price_czk = ?, stock_quantity = ?, sku = ?, image_url = ?, gallery_json = ?, delivery_type = ?, is_active = ?, is_featured = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?'
    ).run(resolved.type, resolved.product_type_id, category_id || null, title_cz, title_en || '', generatedSlug, description_cz || null, description_en || null, price_czk || 0, stock_quantity || 0, sku || null, image_url || null, JSON.stringify(gallery_json || []), delivery_type || 'physical', is_active ? 1 : 0, is_featured ? 1 : 0, req.params.id);
    if (color_ids && Array.isArray(color_ids)) {
      await db.prepare('DELETE FROM product_colors WHERE product_id = ?').run(req.params.id);
      const insertColor = db.prepare('INSERT OR IGNORE INTO product_colors (product_id, color_id) VALUES (?, ?)');
      for (const colorId of color_ids) {
        await insertColor.run(req.params.id, colorId);
      }
    }
    const product = await db.prepare('SELECT * FROM products WHERE id = ?').get(req.params.id);
    const colors = await db.prepare('SELECT c.* FROM colors c JOIN product_colors pc ON c.id = pc.color_id WHERE pc.product_id = ?').all(req.params.id);
    res.json({ message: 'Product updated successfully', product, colors });
  } catch (error) {
    logger.fromError('product_update', error);
    res.status(400).json({ error: 'Bad request' });
  }
});

router.delete('/:id', AuthMiddleware.verifyToken, AuthMiddleware.adminOnly, async (req, res) => {
  try {
    await db.prepare('DELETE FROM product_colors WHERE product_id = ?').run(req.params.id);
    await db.prepare('DELETE FROM set_products WHERE product_id = ?').run(req.params.id);
    await db.prepare('DELETE FROM products WHERE id = ?').run(req.params.id);
    res.json({ message: 'Product deleted successfully' });
  } catch (error) {
    logger.fromError('product_delete', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
