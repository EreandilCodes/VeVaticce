import request from 'supertest';
import { createTestApp, getAdminToken, authHeader } from './helpers.js';

describe('Product Types', () => {
  let app, token;

  beforeAll(async () => {
    app = await createTestApp();
    token = await getAdminToken(app);
  });

  describe('GET /api/product-types', () => {
    it('returns active product types (public)', async () => {
      const res = await request(app).get('/api/product-types');
      expect(res.status).toBe(200);
      expect(Array.isArray(res.body)).toBe(true);
      expect(res.body.length).toBeGreaterThanOrEqual(7);
      res.body.forEach(t => {
        expect(t.is_active).toBeTruthy();
      });
    });
  });

  describe('GET /api/product-types/admin/all', () => {
    it('returns all product types including inactive (admin)', async () => {
      const res = await request(app)
        .get('/api/product-types/admin/all')
        .set('Authorization', `Bearer ${token}`);
      expect(res.status).toBe(200);
      expect(Array.isArray(res.body)).toBe(true);
    });

    it('rejects non-admin users', async () => {
      const res = await request(app).get('/api/product-types/admin/all');
      expect(res.status).toBe(401);
    });
  });

  describe('POST /api/product-types', () => {
    it('creates a new product type', async () => {
      const res = await request(app)
        .post('/api/product-types')
        .set('Authorization', `Bearer ${token}`)
        .send({ name_cz: 'New Type', name_en: 'New Type EN', slug: 'new-type', display_order: 10 });
      expect(res.status).toBe(201);
      expect(res.body.name_cz).toBe('New Type');
      expect(res.body.slug).toBe('new-type');
    });

    it('rejects missing required fields', async () => {
      const res = await request(app)
        .post('/api/product-types')
        .set('Authorization', `Bearer ${token}`)
        .send({ name_en: 'Only EN' });
      expect(res.status).toBe(400);
    });

    it('rejects duplicate slug', async () => {
      const res = await request(app)
        .post('/api/product-types')
        .set('Authorization', `Bearer ${token}`)
        .send({ name_cz: 'Duplicate', slug: 'yarn' });
      expect(res.status).toBe(400);
    });

    it('rejects unauthenticated requests', async () => {
      const res = await request(app)
        .post('/api/product-types')
        .send({ name_cz: 'No Auth', slug: 'no-auth' });
      expect(res.status).toBe(401);
    });
  });

  describe('PUT /api/product-types/:id', () => {
    it('updates an existing product type', async () => {
      const created = await request(app)
        .post('/api/product-types')
        .set('Authorization', `Bearer ${token}`)
        .send({ name_cz: 'To Update', slug: 'to-update' });
      const id = created.body.id;

      const res = await request(app)
        .put(`/api/product-types/${id}`)
        .set('Authorization', `Bearer ${token}`)
        .send({ name_cz: 'Updated Type', name_en: 'Updated EN', slug: 'to-update', is_active: true, display_order: 5 });
      expect(res.status).toBe(200);
      expect(res.body.name_cz).toBe('Updated Type');
    });
  });

  describe('DELETE /api/product-types/:id', () => {
    it('deletes an unused product type', async () => {
      const created = await request(app)
        .post('/api/product-types')
        .set('Authorization', `Bearer ${token}`)
        .send({ name_cz: 'To Delete', slug: 'to-delete-type' });

      const res = await request(app)
        .delete(`/api/product-types/${created.body.id}`)
        .set('Authorization', `Bearer ${token}`);
      expect(res.status).toBe(200);
    });

    it('prevents deletion of product type in use by products', async () => {
      const pt = await request(app)
        .post('/api/product-types')
        .set('Authorization', `Bearer ${token}`)
        .send({ name_cz: 'Protected', slug: 'protected-type' });
      await request(app)
        .post('/api/products')
        .set('Authorization', `Bearer ${token}`)
        .send({ title_cz: 'Using Product', product_type_id: pt.body.id });
      const res = await request(app)
        .delete(`/api/product-types/${pt.body.id}`)
        .set('Authorization', `Bearer ${token}`);
      expect(res.status).toBe(400);
      expect(res.body.error).toContain('in use');
    });
  });
});
