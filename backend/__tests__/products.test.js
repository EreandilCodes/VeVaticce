import request from 'supertest';
import { createTestApp, getAdminToken, seedProductType, seedColor } from './helpers.js';

describe('Products', () => {
  let app, token;

  beforeAll(async () => {
    app = await createTestApp();
    token = await getAdminToken(app);
  });

  describe('GET /api/products', () => {
    it('returns active products (public)', async () => {
      const res = await request(app).get('/api/products');
      expect(res.status).toBe(200);
      expect(Array.isArray(res.body)).toBe(true);
    });

    it('filters by product_type_id', async () => {
      const pt = await seedProductType(app, { name_cz: 'FilterType', slug: 'filter-type' });
      await request(app)
        .post('/api/products')
        .set('Authorization', `Bearer ${token}`)
        .send({ title_cz: 'Filtered Product', product_type_id: pt.id });
      const res = await request(app).get(`/api/products?product_type_id=${pt.id}`);
      expect(res.body.length).toBeGreaterThanOrEqual(1);
      res.body.forEach(p => {
        expect(p.product_type_id).toBe(pt.id);
      });
    });

    it('filters by search query', async () => {
      const res = await request(app).get('/api/products?search=Filtered');
      expect(res.status).toBe(200);
      expect(res.body.length).toBeGreaterThanOrEqual(1);
    });
  });

  describe('POST /api/products', () => {
    it('creates a product with product type', async () => {
      const pt = await seedProductType(app, { name_cz: 'ProdType', slug: 'prod-type' });
      const res = await request(app)
        .post('/api/products')
        .set('Authorization', `Bearer ${token}`)
        .send({
          title_cz: 'New Product',
          title_en: 'New Product EN',
          price_czk: 299,
          stock_quantity: 50,
          product_type_id: pt.id,
          sku: 'TST-001',
          delivery_type: 'physical',
          is_active: true,
          is_featured: false
        });
      expect(res.status).toBe(201);
      expect(res.body.product.product_type_id).toBe(pt.id);
      expect(res.body.product.price_czk).toBe(299);
    });

    it('creates a product with multiple colors', async () => {
      const c1 = await seedColor(app, { name_cz: 'PC1', slug: 'pc1', hex_code: '#FF0000' });
      const c2 = await seedColor(app, { name_cz: 'PC2', slug: 'pc2', hex_code: '#00FF00' });
      const res = await request(app)
        .post('/api/products')
        .set('Authorization', `Bearer ${token}`)
        .send({ title_cz: 'Colored Product', color_ids: [c1.id, c2.id] });
      expect(res.status).toBe(201);
      expect(res.body.colors.length).toBe(2);
    });

    it('creates a product without colors', async () => {
      const res = await request(app)
        .post('/api/products')
        .set('Authorization', `Bearer ${token}`)
        .send({ title_cz: 'No Color Product' });
      expect(res.status).toBe(201);
      expect(res.body.colors).toEqual([]);
    });
  });

  describe('PUT /api/products/:id', () => {
    it('updates a product and preserves colors', async () => {
      const c1 = await seedColor(app, { name_cz: 'UpdCol', slug: 'updcol', hex_code: '#FF0000' });
      const created = await request(app)
        .post('/api/products')
        .set('Authorization', `Bearer ${token}`)
        .send({ title_cz: 'Update Me', color_ids: [c1.id] });
      const id = created.body.product.id;

      const res = await request(app)
        .put(`/api/products/${id}`)
        .set('Authorization', `Bearer ${token}`)
        .send({ title_cz: 'Updated Product', price_czk: 399, color_ids: [c1.id] });
      expect(res.status).toBe(200);
      expect(res.body.product.title_cz).toBe('Updated Product');
      expect(res.body.product.price_czk).toBe(399);
      expect(res.body.colors.length).toBe(1);
    });

    it('clears colors when updating with empty array', async () => {
      const c1 = await seedColor(app, { name_cz: 'ClrCol', slug: 'clrcol', hex_code: '#FF0000' });
      const created = await request(app)
        .post('/api/products')
        .set('Authorization', `Bearer ${token}`)
        .send({ title_cz: 'Clear Colors', color_ids: [c1.id] });
      const id = created.body.product.id;

      const res = await request(app)
        .put(`/api/products/${id}`)
        .set('Authorization', `Bearer ${token}`)
        .send({ title_cz: 'Cleared Colors', color_ids: [] });
      expect(res.status).toBe(200);
      expect(res.body.colors).toEqual([]);
    });

    it('changes product type', async () => {
      const pt1 = await seedProductType(app, { name_cz: 'OrigType', slug: 'orig-type' });
      const pt2 = await seedProductType(app, { name_cz: 'NewType', slug: 'new-type' });
      const created = await request(app)
        .post('/api/products')
        .set('Authorization', `Bearer ${token}`)
        .send({ title_cz: 'Type Changer', product_type_id: pt1.id });
      const id = created.body.product.id;

      const res = await request(app)
        .put(`/api/products/${id}`)
        .set('Authorization', `Bearer ${token}`)
        .send({ title_cz: 'Type Changed', product_type_id: pt2.id });
      expect(res.status).toBe(200);
      expect(res.body.product.product_type_id).toBe(pt2.id);
    });
  });

  describe('DELETE /api/products/:id', () => {
    it('deletes a product and cleans up relationships', async () => {
      const created = await request(app)
        .post('/api/products')
        .set('Authorization', `Bearer ${token}`)
        .send({ title_cz: 'To Delete Product' });
      const id = created.body.product.id;

      const res = await request(app)
        .delete(`/api/products/${id}`)
        .set('Authorization', `Bearer ${token}`);
      expect(res.status).toBe(200);

      const getRes = await request(app).get(`/api/products/${id}`);
      expect(getRes.status).toBe(404);
    });
  });

  describe('GET /api/products/:id', () => {
    it('returns product with colors', async () => {
      const c1 = await seedColor(app, { name_cz: 'DetailCol', slug: 'detailcol', hex_code: '#FF0000' });
      const created = await request(app)
        .post('/api/products')
        .set('Authorization', `Bearer ${token}`)
        .send({ title_cz: 'Detail View', color_ids: [c1.id] });
      const id = created.body.product.id;

      const res = await request(app).get(`/api/products/${id}`);
      expect(res.status).toBe(200);
      expect(res.body.colors).toBeDefined();
      expect(res.body.colors.length).toBe(1);
    });
  });
});
