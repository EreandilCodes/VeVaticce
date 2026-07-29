import express from 'express';
import { logger } from '../logger.js';
import { AuthMiddleware } from '../middleware/auth.js';
import db from '../database.js';

const router = express.Router();

router.get('/admin/all', AuthMiddleware.verifyToken, AuthMiddleware.adminOnly, async (req, res) => {
  try {
    const sections = await db.prepare('SELECT * FROM page_content ORDER BY display_order ASC').all();
    res.json(sections);
  } catch (error) {
    logger.fromError('pages_admin_fetch', error);
    res.status(500).json({ error: 'Failed to fetch sections' });
  }
});

router.get('/', async (req, res) => {
  try {
    const sections = await db.prepare('SELECT * FROM page_content WHERE is_active = TRUE ORDER BY display_order ASC').all();
    res.json(sections);
  } catch (error) {
    logger.fromError('pages_fetch', error);
    res.status(500).json({ error: 'Failed to fetch page content' });
  }
});

router.get('/:key', async (req, res) => {
  try {
    const { key } = req.params;
    const section = await db.prepare('SELECT * FROM page_content WHERE section_key = ?').get(key);
    if (!section) return res.status(404).json({ error: 'Section not found' });
    res.json(section);
  } catch (error) {
    logger.fromError('page_fetch', error);
    res.status(500).json({ error: 'Failed to fetch page section' });
  }
});

router.post('/', AuthMiddleware.verifyToken, AuthMiddleware.adminOnly, async (req, res) => {
  try {
    const { section_key, section_title, section_title_cz, section_title_en, content, content_cz, content_en, image_url, is_active } = req.body;
    const cz = section_title_cz || section_title || '';
    const en = section_title_en || '';
    if (!section_key || !cz) return res.status(400).json({ error: 'Section key and Czech title are required' });
    const maxOrderResult = await db.prepare('SELECT MAX(display_order) as max FROM page_content').get();
    const nextOrder = (maxOrderResult.max || 0) + 1;
    const result = await db.prepare(
      'INSERT INTO page_content (section_key, section_title, section_title_cz, section_title_en, content, content_cz, content_en, image_url, display_order, is_active) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
    ).run(section_key, cz, cz, en, (content_cz || content || ''), (content_cz || content || ''), (content_en || ''), image_url || null, nextOrder, is_active !== undefined ? (is_active ? 1 : 0) : 1);
    const newSection = await db.prepare('SELECT * FROM page_content WHERE id = ?').get(result.lastInsertRowid);
    res.json(newSection);
  } catch (error) {
    logger.fromError('page_create', error);
    if (error.message && error.message.includes('UNIQUE constraint')) {
      return res.status(400).json({ error: 'Section with this key already exists' });
    }
    res.status(500).json({ error: 'Failed to create page section' });
  }
});

router.put('/reorder-batch', AuthMiddleware.verifyToken, AuthMiddleware.adminOnly, async (req, res) => {
  try {
    const { items } = req.body;
    if (!Array.isArray(items) || items.length === 0) return res.status(400).json({ error: 'items array required' });
    const stmt = db.prepare('UPDATE page_content SET display_order = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?');
    for (const item of items) {
      stmt.run(item.display_order, item.id);
    }
    res.json({ message: 'Page order saved successfully' });
  } catch (error) {
    logger.fromError('page_reorder', error);
    res.status(500).json({ error: 'Failed to reorder page sections' });
  }
});

router.put('/:id', AuthMiddleware.verifyToken, AuthMiddleware.adminOnly, async (req, res) => {
  try {
    const { section_key, section_title, section_title_cz, section_title_en, content, content_cz, content_en, image_url, is_active, display_order } = req.body;
    const cz = section_title_cz || section_title || '';
    const en = section_title_en || '';
    if (!section_key || !cz) return res.status(400).json({ error: 'Section key and Czech title are required' });
    await db.prepare(
      'UPDATE page_content SET section_key = ?, section_title = ?, section_title_cz = ?, section_title_en = ?, content = ?, content_cz = ?, content_en = ?, image_url = ?, is_active = ?, display_order = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?'
    ).run(section_key, cz, cz, en, (content_cz || content || ''), (content_cz || content || ''), (content_en || ''), image_url || null, is_active ? 1 : 0, display_order || 0, req.params.id);
    const section = await db.prepare('SELECT * FROM page_content WHERE id = ?').get(req.params.id);
    res.json(section);
  } catch (error) {
    logger.fromError('page_update', error);
    res.status(500).json({ error: 'Failed to update page section' });
  }
});

router.delete('/:id', AuthMiddleware.verifyToken, AuthMiddleware.adminOnly, async (req, res) => {
  try {
    await db.prepare('DELETE FROM page_content WHERE id = ?').run(req.params.id);
    res.json({ message: 'Page section deleted successfully' });
  } catch (error) {
    logger.fromError('page_delete', error);
    res.status(500).json({ error: 'Failed to delete page section' });
  }
});

export default router;
