import express from 'express';
import { AuthMiddleware } from '../middleware/auth.js';
import db from '../database.js';
import { logger } from '../logger.js';

const router = express.Router();

function generateSlug(title) {
  const map = { 'á':'a','ä':'a','č':'c','ď':'d','é':'e','ě':'e','ë':'e','í':'i','ï':'i','ň':'n','ó':'o','ö':'o','ř':'r','š':'s','ť':'t','ú':'u','ů':'u','ü':'u','ý':'y','ž':'z' };
  return title.replace(/[áäčďéěëíïňóöřšťúůüýž]/g, c => map[c]).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

router.get('/', async (req, res) => {
  try {
    const { project_id, is_active, is_featured, slug } = req.query;
    let sql = 'SELECT * FROM crochet_sets WHERE 1=1';
    const params = [];
    if (project_id) { sql += ' AND project_id = ?'; params.push(project_id); }
    if (is_active !== undefined) { sql += ' AND is_active = ?'; params.push(is_active === 'true' ? 1 : 0); }
    if (is_featured !== undefined) { sql += ' AND is_featured = ?'; params.push(is_featured === 'true' ? 1 : 0); }
    if (slug) { sql += ' AND slug = ?'; params.push(slug); }
    sql += ' ORDER BY created_at DESC';
    const sets = await db.prepare(sql).all(...params);
    res.json(sets);
  } catch (error) {
    logger.fromError('sets_fetch', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/admin/all', AuthMiddleware.verifyToken, AuthMiddleware.adminOnly, async (req, res) => {
  try {
    const sets = await db.prepare('SELECT * FROM crochet_sets ORDER BY created_at DESC').all();
    res.json(sets);
  } catch (error) {
    logger.fromError('sets_admin_fetch', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const setItem = await db.prepare('SELECT * FROM crochet_sets WHERE id = ?').get(req.params.id);
    if (!setItem) return res.status(404).json({ error: 'Set not found' });
    const products = await db.prepare('SELECT p.* FROM products p JOIN set_products sp ON p.id = sp.product_id WHERE sp.set_id = ?').all(req.params.id);
    const patterns = await db.prepare('SELECT dp.* FROM digital_patterns dp JOIN set_patterns sp ON dp.id = sp.pattern_id WHERE sp.set_id = ?').all(req.params.id);
    res.json({ ...setItem, products, patterns });
  } catch (error) {
    logger.fromError('set_fetch', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/', AuthMiddleware.verifyToken, AuthMiddleware.adminOnly, async (req, res) => {
  try {
    const { project_id, product_id, title_cz, title_en, description_cz, description_en, what_is_inside_cz, what_is_inside_en, difficulty_level_id, estimated_time, main_image, gallery_json, is_active, is_featured, product_ids, pattern_ids } = req.body;
    const slug = generateSlug(title_cz || title_en);
    const result = await db.prepare(
      'INSERT INTO crochet_sets (project_id, product_id, title_cz, title_en, slug, description_cz, description_en, what_is_inside_cz, what_is_inside_en, difficulty_level_id, estimated_time, main_image, gallery_json, is_active, is_featured) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
    ).run(project_id || null, product_id || null, title_cz, title_en, slug, description_cz || null, description_en || null, what_is_inside_cz || null, what_is_inside_en || null, difficulty_level_id || null, estimated_time || null, main_image || null, JSON.stringify(gallery_json || []), is_active ? 1 : 0, is_featured ? 1 : 0);
    const setId = result.lastInsertRowid;
    if (product_ids && Array.isArray(product_ids) && product_ids.length > 0) {
      const insertSp = db.prepare('INSERT OR IGNORE INTO set_products (set_id, product_id) VALUES (?, ?)');
      for (const pid of product_ids) {
        await insertSp.run(setId, pid);
      }
    }
    if (pattern_ids && Array.isArray(pattern_ids) && pattern_ids.length > 0) {
      const insertSpt = db.prepare('INSERT OR IGNORE INTO set_patterns (set_id, pattern_id) VALUES (?, ?)');
      for (const pid of pattern_ids) {
        await insertSpt.run(setId, pid);
      }
    }
    const setItem = await db.prepare('SELECT * FROM crochet_sets WHERE id = ?').get(setId);
    const products = await db.prepare('SELECT p.* FROM products p JOIN set_products sp ON p.id = sp.product_id WHERE sp.set_id = ?').all(setId);
    const patterns = await db.prepare('SELECT dp.* FROM digital_patterns dp JOIN set_patterns sp ON dp.id = sp.pattern_id WHERE sp.set_id = ?').all(setId);
    res.status(201).json({ message: 'Set created successfully', set: { ...setItem, products, patterns } });
  } catch (error) {
    logger.fromError('set_create', error);
    res.status(400).json({ error: 'Bad request' });
  }
});

router.put('/:id', AuthMiddleware.verifyToken, AuthMiddleware.adminOnly, async (req, res) => {
  try {
    const { project_id, product_id, title_cz, title_en, description_cz, description_en, what_is_inside_cz, what_is_inside_en, difficulty_level_id, estimated_time, main_image, gallery_json, is_active, is_featured, product_ids, pattern_ids } = req.body;
    const slug = generateSlug(title_cz || title_en);
    await db.prepare(
      'UPDATE crochet_sets SET project_id = ?, product_id = ?, title_cz = ?, title_en = ?, slug = ?, description_cz = ?, description_en = ?, what_is_inside_cz = ?, what_is_inside_en = ?, difficulty_level_id = ?, estimated_time = ?, main_image = ?, gallery_json = ?, is_active = ?, is_featured = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?'
    ).run(project_id || null, product_id || null, title_cz, title_en, slug, description_cz || null, description_en || null, what_is_inside_cz || null, what_is_inside_en || null, difficulty_level_id || null, estimated_time || null, main_image || null, JSON.stringify(gallery_json || []), is_active ? 1 : 0, is_featured ? 1 : 0, req.params.id);
    if (product_ids && Array.isArray(product_ids)) {
      await db.prepare('DELETE FROM set_products WHERE set_id = ?').run(req.params.id);
      const insertSp = db.prepare('INSERT OR IGNORE INTO set_products (set_id, product_id) VALUES (?, ?)');
      for (const pid of product_ids) {
        await insertSp.run(req.params.id, pid);
      }
    }
    if (pattern_ids && Array.isArray(pattern_ids)) {
      await db.prepare('DELETE FROM set_patterns WHERE set_id = ?').run(req.params.id);
      const insertSpt = db.prepare('INSERT OR IGNORE INTO set_patterns (set_id, pattern_id) VALUES (?, ?)');
      for (const pid of pattern_ids) {
        await insertSpt.run(req.params.id, pid);
      }
    }
    const setItem = await db.prepare('SELECT * FROM crochet_sets WHERE id = ?').get(req.params.id);
    const products = await db.prepare('SELECT p.* FROM products p JOIN set_products sp ON p.id = sp.product_id WHERE sp.set_id = ?').all(req.params.id);
    const patterns = await db.prepare('SELECT dp.* FROM digital_patterns dp JOIN set_patterns sp ON dp.id = sp.pattern_id WHERE sp.set_id = ?').all(req.params.id);
    res.json({ message: 'Set updated successfully', set: { ...setItem, products, patterns } });
  } catch (error) {
    logger.fromError('set_update', error);
    res.status(400).json({ error: 'Bad request' });
  }
});

router.delete('/:id', AuthMiddleware.verifyToken, AuthMiddleware.adminOnly, async (req, res) => {
  try {
    await db.prepare('DELETE FROM set_products WHERE set_id = ?').run(req.params.id);
    await db.prepare('DELETE FROM set_patterns WHERE set_id = ?').run(req.params.id);
    await db.prepare('DELETE FROM crochet_sets WHERE id = ?').run(req.params.id);
    res.json({ message: 'Set deleted successfully' });
  } catch (error) {
    logger.fromError('set_delete', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
