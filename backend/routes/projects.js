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
    const { difficulty, season, featured, is_active } = req.query;
    let sql = 'SELECT * FROM projects WHERE 1=1';
    const params = [];
    if (difficulty) { sql += ' AND difficulty_level_id = ?'; params.push(difficulty); }
    if (season) { sql += ' AND season = ?'; params.push(season); }
    if (featured !== undefined) { sql += ' AND is_featured = ?'; params.push(featured === 'true' ? 1 : 0); }
    if (is_active !== undefined) { sql += ' AND is_active = ?'; params.push(is_active === 'true' ? 1 : 0); }
    sql += ' ORDER BY display_order ASC, created_at DESC';
    const projects = await db.prepare(sql).all(...params);
    res.json(projects);
  } catch (error) {
    logger.fromError('projects_fetch', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/admin/all', AuthMiddleware.verifyToken, AuthMiddleware.adminOnly, async (req, res) => {
  try {
    const projects = await db.prepare('SELECT * FROM projects ORDER BY display_order ASC, created_at DESC').all();
    res.json(projects);
  } catch (error) {
    logger.fromError('projects_admin_fetch', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const project = await db.prepare('SELECT * FROM projects WHERE id = ?').get(req.params.id);
    if (!project) return res.status(404).json({ error: 'Project not found' });
    res.json(project);
  } catch (error) {
    logger.fromError('project_fetch', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/', AuthMiddleware.verifyToken, AuthMiddleware.adminOnly, async (req, res) => {
  try {
    const { title_cz, title_en, description_cz, description_en, main_image, gallery_json, difficulty_level_id, estimated_time, project_type_id, season, is_active, is_featured, display_order } = req.body;
    const slug = generateSlug(title_cz || title_en);
    const result = await db.prepare(
      'INSERT INTO projects (title_cz, title_en, slug, description_cz, description_en, main_image, gallery_json, difficulty_level_id, estimated_time, project_type_id, season, is_active, is_featured, display_order) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
    ).run(title_cz, title_en, slug, description_cz || null, description_en || null, main_image || null, JSON.stringify(gallery_json || []), difficulty_level_id || null, estimated_time || null, project_type_id || null, season || null, is_active ? 1 : 0, is_featured ? 1 : 0, display_order || 0);
    const project = await db.prepare('SELECT * FROM projects WHERE id = ?').get(result.lastInsertRowid);
    res.status(201).json({ message: 'Project created successfully', project });
  } catch (error) {
    logger.fromError('project_create', error);
    res.status(400).json({ error: 'Bad request' });
  }
});

router.put('/:id', AuthMiddleware.verifyToken, AuthMiddleware.adminOnly, async (req, res) => {
  try {
    const { title_cz, title_en, description_cz, description_en, main_image, gallery_json, difficulty_level_id, estimated_time, project_type_id, season, is_active, is_featured, display_order } = req.body;
    const slug = generateSlug(title_cz || title_en);
    await db.prepare(
      'UPDATE projects SET title_cz = ?, title_en = ?, slug = ?, description_cz = ?, description_en = ?, main_image = ?, gallery_json = ?, difficulty_level_id = ?, estimated_time = ?, project_type_id = ?, season = ?, is_active = ?, is_featured = ?, display_order = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?'
    ).run(title_cz, title_en, slug, description_cz || null, description_en || null, main_image || null, JSON.stringify(gallery_json || []), difficulty_level_id || null, estimated_time || null, project_type_id || null, season || null, is_active ? 1 : 0, is_featured ? 1 : 0, display_order || 0, req.params.id);
    const project = await db.prepare('SELECT * FROM projects WHERE id = ?').get(req.params.id);
    res.json({ message: 'Project updated successfully', project });
  } catch (error) {
    logger.fromError('project_update', error);
    res.status(400).json({ error: 'Bad request' });
  }
});

router.delete('/:id', AuthMiddleware.verifyToken, AuthMiddleware.adminOnly, async (req, res) => {
  try {
    await db.prepare('DELETE FROM projects WHERE id = ?').run(req.params.id);
    res.json({ message: 'Project deleted successfully' });
  } catch (error) {
    logger.fromError('project_delete', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
