import express from 'express';
import { AuthMiddleware } from '../middleware/auth.js';
import db from '../database.js';
import { logger } from '../logger.js';

const router = express.Router();

router.get('/folders', async (req, res) => {
  try {
    const folders = await db.prepare('SELECT * FROM gallery_folders ORDER BY display_order ASC').all();
    res.json(folders);
  } catch (error) {
    logger.fromError('folders_fetch', error);
    res.status(500).json({ error: 'Failed to fetch folders' });
  }
});

router.get('/images', async (req, res) => {
  try {
    const { folder_id } = req.query;
    let sql = 'SELECT * FROM gallery_images WHERE 1=1';
    const params = [];
    if (folder_id) { sql += ' AND folder_id = ?'; params.push(folder_id); }
    sql += ' ORDER BY display_order ASC, created_at DESC';
    const images = await db.prepare(sql).all(...params);
    res.json(images);
  } catch (error) {
    logger.fromError('images_fetch', error);
    res.status(500).json({ error: 'Failed to fetch images' });
  }
});

router.get('/folders/admin/all', AuthMiddleware.verifyToken, AuthMiddleware.adminOnly, async (req, res) => {
  try {
    const folders = await db.prepare('SELECT * FROM gallery_folders ORDER BY display_order ASC').all();
    res.json(folders);
  } catch (error) {
    logger.fromError('folders_admin_fetch', error);
    res.status(500).json({ error: 'Failed to fetch folders' });
  }
});

router.get('/images/admin/all', AuthMiddleware.verifyToken, AuthMiddleware.adminOnly, async (req, res) => {
  try {
    const images = await db.prepare('SELECT * FROM gallery_images ORDER BY created_at DESC').all();
    res.json(images);
  } catch (error) {
    logger.fromError('images_admin_fetch', error);
    res.status(500).json({ error: 'Failed to fetch images' });
  }
});

router.post('/folders', AuthMiddleware.verifyToken, AuthMiddleware.adminOnly, async (req, res) => {
  try {
    const { name_cz, name_en, slug, parent_id, display_order } = req.body;
    if (!name_cz || !name_en) return res.status(400).json({ error: 'Name (CZ/EN) is required' });
    const result = await db.prepare(
      'INSERT INTO gallery_folders (name_cz, name_en, slug, parent_id, display_order) VALUES (?, ?, ?, ?, ?)'
    ).run(name_cz, name_en, slug || null, parent_id || null, display_order || 0);
    const folder = await db.prepare('SELECT * FROM gallery_folders WHERE id = ?').get(result.lastInsertRowid);
    res.status(201).json(folder);
  } catch (error) {
    logger.fromError('folder_create', error);
    res.status(500).json({ error: 'Failed to create folder' });
  }
});

router.post('/images', AuthMiddleware.verifyToken, AuthMiddleware.adminOnly, async (req, res) => {
  try {
    const { folder_id, image_url, identifier, title_cz, title_en, description_cz, description_en, tags, display_order } = req.body;
    if (!image_url || !identifier) return res.status(400).json({ error: 'Image URL and identifier are required' });
    const result = await db.prepare(
      'INSERT INTO gallery_images (folder_id, image_url, identifier, title_cz, title_en, description_cz, description_en, tags, display_order) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
    ).run(folder_id || null, image_url, identifier, title_cz || null, title_en || null, description_cz || null, description_en || null, tags || null, display_order || 0);
    const image = await db.prepare('SELECT * FROM gallery_images WHERE id = ?').get(result.lastInsertRowid);
    res.status(201).json(image);
  } catch (error) {
    logger.fromError('image_create', error);
    res.status(500).json({ error: 'Failed to create image' });
  }
});

export default router;
