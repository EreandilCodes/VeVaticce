import express from 'express';
import db from '../database.js';
import { AuthMiddleware } from '../middleware/auth.js';
import { logger } from '../logger.js';

const router = express.Router();

router.get('/', AuthMiddleware.verifyToken, AuthMiddleware.adminOnly, async (req, res) => {
  try {
    const orders = await db.prepare('SELECT * FROM orders ORDER BY created_at DESC').all();
    res.json(orders);
  } catch (error) {
    logger.fromError('orders_fetch', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/me', AuthMiddleware.verifyToken, async (req, res) => {
  try {
    const orders = await db.prepare('SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC').all(req.user.id);
    res.json(orders);
  } catch (error) {
    logger.fromError('orders_me_fetch', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/', async (req, res) => {
  try {
    const { user_id, guest_email, guest_phone, total_price, delivery_method_id, delivery_price, shipping_address_json, items } = req.body;
    if (!items || !Array.isArray(items) || items.length === 0) return res.status(400).json({ error: 'Order items are required' });

    const result = await db.prepare(
      'INSERT INTO orders (user_id, guest_email, guest_phone, total_price, delivery_method_id, delivery_price, shipping_address_json) VALUES (?, ?, ?, ?, ?, ?, ?)'
    ).run(user_id || null, guest_email || null, guest_phone || null, total_price, delivery_method_id || null, delivery_price || 0, JSON.stringify(shipping_address_json || {}));

    let hasDigital = false;
    for (const item of items) {
      await db.prepare(
        'INSERT INTO order_items (order_id, product_id, set_variant_id, product_type, quantity, unit_price, total_price) VALUES (?, ?, ?, ?, ?, ?, ?)'
      ).run(result.lastInsertRowid, item.product_id || null, item.set_variant_id || null, item.product_type || 'product', item.quantity || 1, item.unit_price || 0, item.total_price || 0);
      if (item.delivery_type === 'digital') hasDigital = true;
      // Deduct stock for physical products only
      if (item.product_type === 'product' || item.product_type === 'set_variant') {
        if (item.product_id) {
          await db.prepare('UPDATE products SET stock_quantity = stock_quantity - ? WHERE id = ?').run(item.quantity || 1, item.product_id);
        } else if (item.set_variant_id) {
          await db.prepare('UPDATE set_variants SET stock_quantity = stock_quantity - ? WHERE id = ?').run(item.quantity || 1, item.set_variant_id);
        }
      }
    }

    const digitalStatus = hasDigital ? 'pending' : 'not_applicable';
    await db.prepare('UPDATE orders SET digital_delivery_status = ? WHERE id = ?').run(digitalStatus, result.lastInsertRowid);

    const order = await db.prepare('SELECT * FROM orders WHERE id = ?').get(result.lastInsertRowid);
    res.status(201).json({ message: 'Order created successfully', order });
  } catch (error) {
    logger.fromError('order_create', error);
    res.status(400).json({ error: 'Bad request' });
  }
});

router.put('/:id/status', AuthMiddleware.verifyToken, AuthMiddleware.adminOnly, async (req, res) => {
  try {
    const { status } = req.body;
    await db.prepare('UPDATE orders SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(status, req.params.id);
    const order = await db.prepare('SELECT * FROM orders WHERE id = ?').get(req.params.id);
    res.json({ message: 'Order status updated', order });
  } catch (error) {
    logger.fromError('order_status_update', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/:id', AuthMiddleware.verifyToken, async (req, res) => {
  try {
    const order = await db.prepare('SELECT * FROM orders WHERE id = ?').get(req.params.id);
    if (!order) return res.status(404).json({ error: 'Order not found' });
    const items = await db.prepare('SELECT * FROM order_items WHERE order_id = ?').all(req.params.id);
    res.json({ ...order, items });
  } catch (error) {
    logger.fromError('order_fetch', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
