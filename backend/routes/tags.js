import express from 'express';
import { AuthMiddleware } from '../middleware/auth.js';
import db from '../database.js';
import { logger } from '../logger.js';

const router = express.Router();

router.get('/', async (req, res) => {
  try {
    const tags = await db.prepare('SELECT * FROM tags ORDER BY name_cz ASC').all();
    res.json(tags);
  } catch (error) {
    logger.fromError('tags_fetch', error);
    res.status(500).json({ error: 'Failed to fetch tags' });
  }
});

router.post('/', AuthMiddleware.verifyToken, AuthMiddleware.adminOnly, async (req, res) => {
  try {
    const { name_cz, name_en, slug } = req.body;
    if (!name_cz || !name_en || !slug) return res.status(400).json({ error: 'Name (CZ/EN) and slug are required' });
    const result = await db.prepare('INSERT INTO tags (name_cz, name_en, slug) VALUES (?, ?, ?)').run(name_cz, name_en, slug);
    const tag = await db.prepare('SELECT * FROM tags WHERE id = ?').get(result.lastInsertRowid);
    res.status(201).json(tag);
  } catch (error) {
    if (error.message && error.message.includes('UNIQUE constraint')) {
      return res.status(400).json({ error: 'Slug already exists' });
    }
    logger.fromError('tag_create', error);
    res.status(500).json({ error: 'Failed to create tag' });
  }
});

router.put('/:id', AuthMiddleware.verifyToken, AuthMiddleware.adminOnly, async (req, res) => {
  try {
    const { name_cz, name_en, slug } = req.body;
    await db.prepare('UPDATE tags SET name_cz = ?, name_en = ?, slug = ? WHERE id = ?').run(name_cz, name_en, slug, req.params.id);
    const tag = await db.prepare('SELECT * FROM tags WHERE id = ?').get(req.params.id);
    res.json(tag);
  } catch (error) {
    logger.fromError('tag_update', error);
    res.status(500).json({ error: 'Failed to update tag' });
  }
});

router.delete('/:id', AuthMiddleware.verifyToken, AuthMiddleware.adminOnly, async (req, res) => {
  try {
    await db.prepare('DELETE FROM tags WHERE id = ?').run(req.params.id);
    res.json({ message: 'Tag deleted successfully' });
  } catch (error) {
    logger.fromError('tag_delete', error);
    res.status(500).json({ error: 'Failed to delete tag' });
  }
});

export default router;
