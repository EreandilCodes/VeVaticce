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
    const { is_published } = req.query;
    let sql = 'SELECT * FROM posts WHERE 1=1';
    const params = [];
    if (is_published !== undefined) { sql += ' AND is_published = ?'; params.push(is_published === 'true' ? 1 : 0); }
    sql += ' ORDER BY created_at DESC';
    const posts = await db.prepare(sql).all(...params);
    res.json(posts);
  } catch (error) {
    logger.fromError('posts_fetch', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/admin/all', AuthMiddleware.verifyToken, AuthMiddleware.adminOnly, async (req, res) => {
  try {
    const posts = await db.prepare('SELECT * FROM posts ORDER BY created_at DESC').all();
    res.json(posts);
  } catch (error) {
    logger.fromError('posts_admin_fetch', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/:slug', async (req, res) => {
  try {
    const post = await db.prepare('SELECT * FROM posts WHERE slug = ?').get(req.params.slug);
    if (!post) return res.status(404).json({ error: 'Post not found' });
    res.json(post);
  } catch (error) {
    logger.fromError('post_fetch', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/', AuthMiddleware.verifyToken, AuthMiddleware.adminOnly, async (req, res) => {
  try {
    const { title_cz, title_en, content_cz, content_en, excerpt_cz, excerpt_en, image_url, is_published, tags_json, related_project_id, related_set_id } = req.body;
    const slug = generateSlug(title_cz || title_en);
    const published_at = is_published ? new Date().toISOString() : null;
    const result = await db.prepare(
      'INSERT INTO posts (title_cz, title_en, slug, content_cz, content_en, excerpt_cz, excerpt_en, image_url, is_published, published_at, tags_json, related_project_id, related_set_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
    ).run(title_cz, title_en, slug, content_cz || null, content_en || null, excerpt_cz || null, excerpt_en || null, image_url || null, is_published ? 1 : 0, published_at, JSON.stringify(tags_json || []), related_project_id || null, related_set_id || null);
    const post = await db.prepare('SELECT * FROM posts WHERE id = ?').get(result.lastInsertRowid);
    res.status(201).json({ message: 'Post created successfully', post });
  } catch (error) {
    logger.fromError('post_create', error);
    res.status(400).json({ error: 'Bad request' });
  }
});

router.put('/:id', AuthMiddleware.verifyToken, AuthMiddleware.adminOnly, async (req, res) => {
  try {
    const { title_cz, title_en, content_cz, content_en, excerpt_cz, excerpt_en, image_url, is_published, tags_json, related_project_id, related_set_id } = req.body;
    const slug = generateSlug(title_cz || title_en);
    const published_at = is_published ? new Date().toISOString() : null;
    await db.prepare(
      'UPDATE posts SET title_cz = ?, title_en = ?, slug = ?, content_cz = ?, content_en = ?, excerpt_cz = ?, excerpt_en = ?, image_url = ?, is_published = ?, published_at = ?, tags_json = ?, related_project_id = ?, related_set_id = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?'
    ).run(title_cz, title_en, slug, content_cz || null, content_en || null, excerpt_cz || null, excerpt_en || null, image_url || null, is_published ? 1 : 0, published_at, JSON.stringify(tags_json || []), related_project_id || null, related_set_id || null, req.params.id);
    const post = await db.prepare('SELECT * FROM posts WHERE id = ?').get(req.params.id);
    res.json({ message: 'Post updated successfully', post });
  } catch (error) {
    logger.fromError('post_update', error);
    res.status(400).json({ error: 'Bad request' });
  }
});

router.delete('/:id', AuthMiddleware.verifyToken, AuthMiddleware.adminOnly, async (req, res) => {
  try {
    await db.prepare('DELETE FROM posts WHERE id = ?').run(req.params.id);
    res.json({ message: 'Post deleted successfully' });
  } catch (error) {
    logger.fromError('post_delete', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
