import express from 'express';
import { AuthMiddleware } from '../middleware/auth.js';
import db from '../database.js';
import { logger } from '../logger.js';

const router = express.Router();

function generateSlug(title) {
  return title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

router.get('/', async (req, res) => {
  try {
    const { project_id, is_active, is_featured } = req.query;
    let sql = 'SELECT * FROM crochet_sets WHERE 1=1';
    const params = [];
    if (project_id) { sql += ' AND project_id = ?'; params.push(project_id); }
    if (is_active !== undefined) { sql += ' AND is_active = ?'; params.push(is_active === 'true' ? 1 : 0); }
    if (is_featured !== undefined) { sql += ' AND is_featured = ?'; params.push(is_featured === 'true' ? 1 : 0); }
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
    res.json(setItem);
  } catch (error) {
    logger.fromError('set_fetch', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/', AuthMiddleware.verifyToken, AuthMiddleware.adminOnly, async (req, res) => {
  try {
    const { project_id, product_id, title_cz, title_en, description_cz, description_en, what_is_inside_cz, what_is_inside_en, difficulty_level_id, estimated_time, main_image, gallery_json, is_active, is_featured } = req.body;
    const slug = generateSlug(title_cz || title_en);
    const result = await db.prepare(
      'INSERT INTO crochet_sets (project_id, product_id, title_cz, title_en, slug, description_cz, description_en, what_is_inside_cz, what_is_inside_en, difficulty_level_id, estimated_time, main_image, gallery_json, is_active, is_featured) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
    ).run(project_id || null, product_id || null, title_cz, title_en, slug, description_cz || null, description_en || null, what_is_inside_cz || null, what_is_inside_en || null, difficulty_level_id || null, estimated_time || null, main_image || null, JSON.stringify(gallery_json || []), is_active ? 1 : 0, is_featured ? 1 : 0);
    const setItem = await db.prepare('SELECT * FROM crochet_sets WHERE id = ?').get(result.lastInsertRowid);
    res.status(201).json({ message: 'Set created successfully', set: setItem });
  } catch (error) {
    logger.fromError('set_create', error);
    res.status(400).json({ error: 'Bad request' });
  }
});

router.put('/:id', AuthMiddleware.verifyToken, AuthMiddleware.adminOnly, async (req, res) => {
  try {
    const { project_id, product_id, title_cz, title_en, description_cz, description_en, what_is_inside_cz, what_is_inside_en, difficulty_level_id, estimated_time, main_image, gallery_json, is_active, is_featured } = req.body;
    const slug = generateSlug(title_cz || title_en);
    await db.prepare(
      'UPDATE crochet_sets SET project_id = ?, product_id = ?, title_cz = ?, title_en = ?, slug = ?, description_cz = ?, description_en = ?, what_is_inside_cz = ?, what_is_inside_en = ?, difficulty_level_id = ?, estimated_time = ?, main_image = ?, gallery_json = ?, is_active = ?, is_featured = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?'
    ).run(project_id || null, product_id || null, title_cz, title_en, slug, description_cz || null, description_en || null, what_is_inside_cz || null, what_is_inside_en || null, difficulty_level_id || null, estimated_time || null, main_image || null, JSON.stringify(gallery_json || []), is_active ? 1 : 0, is_featured ? 1 : 0, req.params.id);
    const setItem = await db.prepare('SELECT * FROM crochet_sets WHERE id = ?').get(req.params.id);
    res.json({ message: 'Set updated successfully', set: setItem });
  } catch (error) {
    logger.fromError('set_update', error);
    res.status(400).json({ error: 'Bad request' });
  }
});

router.delete('/:id', AuthMiddleware.verifyToken, AuthMiddleware.adminOnly, async (req, res) => {
  try {
    await db.prepare('DELETE FROM crochet_sets WHERE id = ?').run(req.params.id);
    res.json({ message: 'Set deleted successfully' });
  } catch (error) {
    logger.fromError('set_delete', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
