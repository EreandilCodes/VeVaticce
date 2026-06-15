import express from 'express';
import { logger } from '../logger.js';
import db from '../database.js';
import { AuthMiddleware } from '../middleware/auth.js';

function extractYouTubeId(input) {
  if (!input || typeof input !== 'string') return null;
  const trimmed = input.trim();
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) return trimmed;
  const patterns = [
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([a-zA-Z0-9_-]{11})/,
    /^([a-zA-Z0-9_-]{11})$/
  ];
  for (const pattern of patterns) {
    const match = trimmed.match(pattern);
    if (match && match[1]) return match[1];
  }
  return null;
}

const router = express.Router();

router.get('/', async (req, res) => {
  try {
    const { project_id, is_active } = req.query;
    let sql = 'SELECT * FROM videos WHERE 1=1';
    const params = [];
    if (project_id) { sql += ' AND project_id = ?'; params.push(project_id); }
    if (is_active !== undefined) { sql += ' AND is_active = ?'; params.push(is_active === 'true' ? 1 : 0); }
    sql += ' ORDER BY display_order ASC, created_at DESC';
    const videos = await db.prepare(sql).all(...params);
    res.json(videos);
  } catch (error) {
    logger.fromError('videos_fetch', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/admin/all', AuthMiddleware.verifyToken, AuthMiddleware.adminOnly, async (req, res) => {
  try {
    const videos = await db.prepare('SELECT * FROM videos ORDER BY display_order ASC, created_at DESC').all();
    res.json(videos);
  } catch (error) {
    logger.fromError('videos_admin_fetch', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const video = await db.prepare('SELECT * FROM videos WHERE id = ?').get(req.params.id);
    if (!video) return res.status(404).json({ error: 'Video not found' });
    res.json(video);
  } catch (error) {
    logger.fromError('video_fetch', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/', AuthMiddleware.verifyToken, AuthMiddleware.adminOnly, async (req, res) => {
  try {
    const { project_id, title_cz, title_en, description_cz, description_en, youtube_url, display_order, is_active } = req.body;
    const youtube_id = extractYouTubeId(youtube_url);
    const result = await db.prepare(
      'INSERT INTO videos (project_id, title_cz, title_en, description_cz, description_en, youtube_url, youtube_id, display_order, is_active) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
    ).run(project_id || null, title_cz, title_en, description_cz || null, description_en || null, youtube_url, youtube_id, display_order || 0, is_active ? 1 : 0);
    const video = await db.prepare('SELECT * FROM videos WHERE id = ?').get(result.lastInsertRowid);
    res.status(201).json({ message: 'Video created successfully', video });
  } catch (error) {
    logger.fromError('video_create', error);
    res.status(400).json({ error: 'Bad request' });
  }
});

router.put('/:id', AuthMiddleware.verifyToken, AuthMiddleware.adminOnly, async (req, res) => {
  try {
    const { project_id, title_cz, title_en, description_cz, description_en, youtube_url, display_order, is_active } = req.body;
    const youtube_id = extractYouTubeId(youtube_url);
    await db.prepare(
      'UPDATE videos SET project_id = ?, title_cz = ?, title_en = ?, description_cz = ?, description_en = ?, youtube_url = ?, youtube_id = ?, display_order = ?, is_active = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?'
    ).run(project_id || null, title_cz, title_en, description_cz || null, description_en || null, youtube_url, youtube_id, display_order || 0, is_active ? 1 : 0, req.params.id);
    const video = await db.prepare('SELECT * FROM videos WHERE id = ?').get(req.params.id);
    res.json({ message: 'Video updated successfully', video });
  } catch (error) {
    logger.fromError('video_update', error);
    res.status(400).json({ error: 'Bad request' });
  }
});

router.delete('/:id', AuthMiddleware.verifyToken, AuthMiddleware.adminOnly, async (req, res) => {
  try {
    await db.prepare('DELETE FROM videos WHERE id = ?').run(req.params.id);
    res.json({ message: 'Video deleted successfully' });
  } catch (error) {
    logger.fromError('video_delete', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
