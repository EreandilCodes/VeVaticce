import express from 'express';
import { AuthMiddleware } from '../middleware/auth.js';
import db from '../database.js';
import { logger } from '../logger.js';

const router = express.Router();

router.get('/', async (req, res) => {
  try {
    const levels = await db.prepare('SELECT * FROM difficulty_levels ORDER BY display_order ASC').all();
    res.json(levels);
  } catch (error) {
    logger.fromError('difficulty_fetch', error);
    res.status(500).json({ error: 'Failed to fetch difficulty levels' });
  }
});

router.post('/', AuthMiddleware.verifyToken, AuthMiddleware.adminOnly, async (req, res) => {
  try {
    const { name_cz, name_en, slug, display_order } = req.body;
    if (!name_cz || !name_en || !slug) return res.status(400).json({ error: 'Name (CZ/EN) and slug are required' });
    const result = await db.prepare(
      'INSERT INTO difficulty_levels (name_cz, name_en, slug, display_order) VALUES (?, ?, ?, ?)'
    ).run(name_cz, name_en, slug, display_order || 0);
    const level = await db.prepare('SELECT * FROM difficulty_levels WHERE id = ?').get(result.lastInsertRowid);
    res.status(201).json(level);
  } catch (error) {
    if (error.message && error.message.includes('UNIQUE constraint')) {
      return res.status(400).json({ error: 'Slug already exists' });
    }
    logger.fromError('difficulty_create', error);
    res.status(500).json({ error: 'Failed to create difficulty level' });
  }
});

router.put('/:id', AuthMiddleware.verifyToken, AuthMiddleware.adminOnly, async (req, res) => {
  try {
    const { name_cz, name_en, slug, display_order } = req.body;
    await db.prepare(
      'UPDATE difficulty_levels SET name_cz = ?, name_en = ?, slug = ?, display_order = ? WHERE id = ?'
    ).run(name_cz, name_en, slug, display_order || 0, req.params.id);
    const level = await db.prepare('SELECT * FROM difficulty_levels WHERE id = ?').get(req.params.id);
    res.json(level);
  } catch (error) {
    logger.fromError('difficulty_update', error);
    res.status(500).json({ error: 'Failed to update difficulty level' });
  }
});

router.delete('/:id', AuthMiddleware.verifyToken, AuthMiddleware.adminOnly, async (req, res) => {
  try {
    await db.prepare('DELETE FROM difficulty_levels WHERE id = ?').run(req.params.id);
    res.json({ message: 'Difficulty level deleted successfully' });
  } catch (error) {
    logger.fromError('difficulty_delete', error);
    res.status(500).json({ error: 'Failed to delete difficulty level' });
  }
});

export default router;
