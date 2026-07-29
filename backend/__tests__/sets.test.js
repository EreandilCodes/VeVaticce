import request from 'supertest';
import { createTestApp, getAdminToken, seedProduct, seedPattern, seedSet } from './helpers.js';

describe('Sets / Kits', () => {
  let app, token;

  beforeAll(async () => {
    app = await createTestApp();
    token = await getAdminToken(app);
  });

  describe('POST /api/sets', () => {
    it('creates a set with products and patterns', async () => {
      const p1 = await seedProduct(app, { title_cz: 'Set Product 1' });
      const p2 = await seedProduct(app, { title_cz: 'Set Product 2' });
      const pat1 = await seedPattern(app, { title_cz: 'Set Pattern 1' });
      const pat2 = await seedPattern(app, { title_cz: 'Set Pattern 2' });

      const res = await request(app)
        .post('/api/sets')
        .set('Authorization', `Bearer ${token}`)
        .send({
          title_cz: 'Complete Set',
          product_ids: [p1.product.id, p2.product.id],
          pattern_ids: [pat1.pattern.id, pat2.pattern.id]
        });
      expect(res.status).toBe(201);
      expect(res.body.set.products.length).toBe(2);
      expect(res.body.set.patterns.length).toBe(2);
    });

    it('creates a set with no products and no patterns', async () => {
      const res = await request(app)
        .post('/api/sets')
        .set('Authorization', `Bearer ${token}`)
        .send({ title_cz: 'Empty Set' });
      expect(res.status).toBe(201);
      expect(res.body.set.products).toEqual([]);
      expect(res.body.set.patterns).toEqual([]);
    });

    it('creates a set with only products', async () => {
      const p1 = await seedProduct(app, { title_cz: 'Only Prod' });
      const res = await request(app)
        .post('/api/sets')
        .set('Authorization', `Bearer ${token}`)
        .send({ title_cz: 'Products Only Set', product_ids: [p1.product.id] });
      expect(res.status).toBe(201);
      expect(res.body.set.products.length).toBe(1);
      expect(res.body.set.patterns.length).toBe(0);
    });

    it('creates a set with only patterns', async () => {
      const pat1 = await seedPattern(app, { title_cz: 'Only Pat' });
      const res = await request(app)
        .post('/api/sets')
        .set('Authorization', `Bearer ${token}`)
        .send({ title_cz: 'Patterns Only Set', pattern_ids: [pat1.pattern.id] });
      expect(res.status).toBe(201);
      expect(res.body.set.products.length).toBe(0);
      expect(res.body.set.patterns.length).toBe(1);
    });

    it('rejects duplicate set membership (idempotent insert)', async () => {
      const p1 = await seedProduct(app, { title_cz: 'Dup Prod' });
      const res = await request(app)
        .post('/api/sets')
        .set('Authorization', `Bearer ${token}`)
        .send({ title_cz: 'Dup Set', product_ids: [p1.product.id, p1.product.id] });
      expect(res.status).toBe(201);
      expect(res.body.set.products.length).toBe(1);
    });
  });

  describe('GET /api/sets/:id', () => {
    it('returns set with products and patterns', async () => {
      const p1 = await seedProduct(app, { title_cz: 'Get Prod' });
      const pat1 = await seedPattern(app, { title_cz: 'Get Pat' });
      const set = await seedSet(app, {
        title_cz: 'Get Set',
        product_ids: [p1.product.id],
        pattern_ids: [pat1.pattern.id]
      });

      const res = await request(app).get(`/api/sets/${set.set.id}`);
      expect(res.status).toBe(200);
      expect(res.body.products.length).toBe(1);
      expect(res.body.patterns.length).toBe(1);
    });

    it('returns 404 for non-existent set', async () => {
      const res = await request(app).get('/api/sets/99999');
      expect(res.status).toBe(404);
    });
  });

  describe('PUT /api/sets/:id', () => {
    it('updates set products and patterns', async () => {
      const p1 = await seedProduct(app, { title_cz: 'Old Prod' });
      const p2 = await seedProduct(app, { title_cz: 'New Prod' });
      const set = await seedSet(app, {
        title_cz: 'Update Set',
        product_ids: [p1.product.id]
      });

      const res = await request(app)
        .put(`/api/sets/${set.set.id}`)
        .set('Authorization', `Bearer ${token}`)
        .send({ title_cz: 'Updated Set', product_ids: [p2.product.id] });
      expect(res.status).toBe(200);
      expect(res.body.set.products.length).toBe(1);
      expect(res.body.set.products[0].id).toBe(p2.product.id);
    });

    it('removes all products when updating with empty array', async () => {
      const p1 = await seedProduct(app, { title_cz: 'Rem Prod' });
      const set = await seedSet(app, {
        title_cz: 'Remove Set',
        product_ids: [p1.product.id]
      });

      const res = await request(app)
        .put(`/api/sets/${set.set.id}`)
        .set('Authorization', `Bearer ${token}`)
        .send({ title_cz: 'Removed Set', product_ids: [] });
      expect(res.status).toBe(200);
      expect(res.body.set.products).toEqual([]);
    });

    it('adds new items without creating duplicates', async () => {
      const p1 = await seedProduct(app, { title_cz: 'Stable Prod' });
      const set = await seedSet(app, {
        title_cz: 'Stable Set',
        product_ids: [p1.product.id]
      });

      const res = await request(app)
        .put(`/api/sets/${set.set.id}`)
        .set('Authorization', `Bearer ${token}`)
        .send({ title_cz: 'Stable Set Updated', product_ids: [p1.product.id] });
      expect(res.status).toBe(200);
      expect(res.body.set.products.length).toBe(1);
    });
  });

  describe('DELETE /api/sets/:id', () => {
    it('deletes a set and its relationships', async () => {
      const p1 = await seedProduct(app, { title_cz: 'Del Prod' });
      const set = await seedSet(app, {
        title_cz: 'Del Set',
        product_ids: [p1.product.id]
      });

      const res = await request(app)
        .delete(`/api/sets/${set.set.id}`)
        .set('Authorization', `Bearer ${token}`);
      expect(res.status).toBe(200);

      const getRes = await request(app).get(`/api/sets/${set.set.id}`);
      expect(getRes.status).toBe(404);
    });
  });

  describe('GET /api/sets (public)', () => {
    it('filters by is_active', async () => {
      const res = await request(app).get('/api/sets?is_active=true');
      expect(res.status).toBe(200);
      expect(Array.isArray(res.body)).toBe(true);
    });
  });
});
