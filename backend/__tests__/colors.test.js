import request from 'supertest';
import { createTestApp, getAdminToken, seedColor, seedProduct } from './helpers.js';

describe('Colors', () => {
  let app, token;

  beforeAll(async () => {
    app = await createTestApp();
    token = await getAdminToken(app);
  });

  describe('GET /api/colors', () => {
    it('returns active colors (public)', async () => {
      const res = await request(app).get('/api/colors');
      expect(res.status).toBe(200);
      expect(Array.isArray(res.body)).toBe(true);
      expect(res.body.length).toBeGreaterThanOrEqual(15);
    });
  });

  describe('POST /api/colors', () => {
    it('creates a new color', async () => {
      const res = await request(app)
        .post('/api/colors')
        .set('Authorization', `Bearer ${token}`)
        .send({ name_cz: 'Lavender', slug: 'lavender', hex_code: '#E6E6FA' });
      expect(res.status).toBe(201);
      expect(res.body.name_cz).toBe('Lavender');
    });

    it('rejects missing name_cz', async () => {
      const res = await request(app)
        .post('/api/colors')
        .set('Authorization', `Bearer ${token}`)
        .send({ slug: 'no-name', hex_code: '#000' });
      expect(res.status).toBe(400);
    });

    it('rejects duplicate slug', async () => {
      const res = await request(app)
        .post('/api/colors')
        .set('Authorization', `Bearer ${token}`)
        .send({ name_cz: 'Dup', slug: 'white' });
      expect(res.status).toBe(400);
    });
  });

  describe('PUT /api/colors/:id', () => {
    it('updates a color', async () => {
      const color = await seedColor(app, { name_cz: 'PreUpdate', slug: 'pre-update' });
      const res = await request(app)
        .put(`/api/colors/${color.id}`)
        .set('Authorization', `Bearer ${token}`)
        .send({ name_cz: 'PostUpdate', name_en: 'Post Update', slug: 'pre-update', hex_code: '#00FF00', is_active: true, display_order: 1 });
      expect(res.status).toBe(200);
      expect(res.body.name_cz).toBe('PostUpdate');
    });
  });

  describe('DELETE /api/colors/:id', () => {
    it('deletes a color and cleans up product_colors', async () => {
      const color = await seedColor(app, { name_cz: 'Del Color', slug: 'del-color' });
      const product = await seedProduct(app, { title_cz: 'Color Del Product', color_ids: [color.id] });

      const res = await request(app)
        .delete(`/api/colors/${color.id}`)
        .set('Authorization', `Bearer ${token}`);
      expect(res.status).toBe(200);

      const getProduct = await request(app).get(`/api/products/${product.product.id}`);
      expect(getProduct.body.colors).toEqual([]);
    });
  });

  describe('Product-Color assignment', () => {
    it('assigns multiple colors to a product', async () => {
      const c1 = await seedColor(app, { name_cz: 'Multi1', slug: 'multi1', hex_code: '#FF0000' });
      const c2 = await seedColor(app, { name_cz: 'Multi2', slug: 'multi2', hex_code: '#00FF00' });
      const product = await seedProduct(app, {
        title_cz: 'Multi Color Product',
        color_ids: [c1.id, c2.id]
      });
      expect(product.product.id).toBeTruthy();
      expect(product.colors.length).toBe(2);
    });

    it('creates a product with no colors', async () => {
      const product = await seedProduct(app, { title_cz: 'No Color Product' });
      expect(product.colors).toEqual([]);
    });

    it('replaces colors on update', async () => {
      const c1 = await seedColor(app, { name_cz: 'Replace1', slug: 'replace1', hex_code: '#FF0000' });
      const c2 = await seedColor(app, { name_cz: 'Replace2', slug: 'replace2', hex_code: '#00FF00' });
      const c3 = await seedColor(app, { name_cz: 'Replace3', slug: 'replace3', hex_code: '#0000FF' });
      const product = await seedProduct(app, { title_cz: 'Replace Colors', color_ids: [c1.id, c2.id] });

      const updated = await request(app)
        .put(`/api/products/${product.product.id}`)
        .set('Authorization', `Bearer ${token}`)
        .send({ title_cz: 'Replace Colors Updated', color_ids: [c2.id, c3.id] });
      expect(updated.body.colors.length).toBe(2);
      expect(updated.body.colors.find(c => c.id === c1.id)).toBeFalsy();
      expect(updated.body.colors.find(c => c.id === c2.id)).toBeTruthy();
      expect(updated.body.colors.find(c => c.id === c3.id)).toBeTruthy();
    });
  });
});
