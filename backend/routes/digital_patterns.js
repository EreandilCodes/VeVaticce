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
    const { project_id, is_active } = req.query;
    let sql = 'SELECT * FROM digital_patterns WHERE 1=1';
    const params = [];
    if (project_id) { sql += ' AND project_id = ?'; params.push(project_id); }
    if (is_active !== undefined) { sql += ' AND is_active = ?'; params.push(is_active === 'true' ? 1 : 0); }
    sql += ' ORDER BY created_at DESC';
    const patterns = await db.prepare(sql).all(...params);
    res.json(patterns);
  } catch (error) {
    logger.fromError('patterns_fetch', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/admin/all', AuthMiddleware.verifyToken, AuthMiddleware.adminOnly, async (req, res) => {
  try {
    const patterns = await db.prepare('SELECT * FROM digital_patterns ORDER BY created_at DESC').all();
    res.json(patterns);
  } catch (error) {
    logger.fromError('patterns_admin_fetch', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const pattern = await db.prepare('SELECT * FROM digital_patterns WHERE id = ?').get(req.params.id);
    if (!pattern) return res.status(404).json({ error: 'Pattern not found' });
    res.json(pattern);
  } catch (error) {
    logger.fromError('pattern_fetch', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/', AuthMiddleware.verifyToken, AuthMiddleware.adminOnly, async (req, res) => {
  try {
    const { project_id, product_id, title_cz, title_en, description_cz, description_en, file_url, delivery_mode, difficulty_level_id, estimated_time, is_active } = req.body;
    const slug = generateSlug(title_cz || title_en);
    const result = await db.prepare(
      'INSERT INTO digital_patterns (project_id, product_id, title_cz, title_en, slug, description_cz, description_en, file_url, delivery_mode, difficulty_level_id, estimated_time, is_active) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
    ).run(project_id || null, product_id || null, title_cz, title_en, slug, description_cz || null, description_en || null, file_url || null, delivery_mode || 'manual', difficulty_level_id || null, estimated_time || null, is_active ? 1 : 0);
    const pattern = await db.prepare('SELECT * FROM digital_patterns WHERE id = ?').get(result.lastInsertRowid);
    res.status(201).json({ message: 'Digital pattern created successfully', pattern });
  } catch (error) {
    logger.fromError('pattern_create', error);
    res.status(400).json({ error: 'Bad request' });
  }
});

router.put('/:id', AuthMiddleware.verifyToken, AuthMiddleware.adminOnly, async (req, res) => {
  try {
    const { project_id, product_id, title_cz, title_en, description_cz, description_en, file_url, delivery_mode, difficulty_level_id, estimated_time, is_active } = req.body;
    const slug = generateSlug(title_cz || title_en);
    await db.prepare(
      'UPDATE digital_patterns SET project_id = ?, product_id = ?, title_cz = ?, title_en = ?, slug = ?, description_cz = ?, description_en = ?, file_url = ?, delivery_mode = ?, difficulty_level_id = ?, estimated_time = ?, is_active = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?'
    ).run(project_id || null, product_id || null, title_cz, title_en, slug, description_cz || null, description_en || null, file_url || null, delivery_mode || 'manual', difficulty_level_id || null, estimated_time || null, is_active ? 1 : 0, req.params.id);
    const pattern = await db.prepare('SELECT * FROM digital_patterns WHERE id = ?').get(req.params.id);
    res.json({ message: 'Digital pattern updated successfully', pattern });
  } catch (error) {
    logger.fromError('pattern_update', error);
    res.status(400).json({ error: 'Bad request' });
  }
});

router.delete('/:id', AuthMiddleware.verifyToken, AuthMiddleware.adminOnly, async (req, res) => {
  try {
    await db.prepare('DELETE FROM set_patterns WHERE pattern_id = ?').run(req.params.id);
    await db.prepare('DELETE FROM digital_patterns WHERE id = ?').run(req.params.id);
    res.json({ message: 'Digital pattern deleted successfully' });
  } catch (error) {
    logger.fromError('pattern_delete', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
