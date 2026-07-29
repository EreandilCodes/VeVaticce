import request from 'supertest';
import { createTestApp, getAdminToken } from './helpers.js';

describe('Validation Logic', () => {
  let app, token;

  beforeAll(async () => {
    app = await createTestApp();
    token = await getAdminToken(app);
  });

  describe('Product Type validation', () => {
    it('requires name_cz and slug for creation', async () => {
      const r1 = await request(app)
        .post('/api/product-types')
        .set('Authorization', `Bearer ${token}`)
        .send({});
      expect(r1.status).toBe(400);

      const r2 = await request(app)
        .post('/api/product-types')
        .set('Authorization', `Bearer ${token}`)
        .send({ name_cz: 'Only Name' });
      expect(r2.status).toBe(400);

      const r3 = await request(app)
        .post('/api/product-types')
        .set('Authorization', `Bearer ${token}`)
        .send({ slug: 'only-slug' });
      expect(r3.status).toBe(400);
    });
  });

  describe('Color validation', () => {
    it('requires name_cz and slug for creation', async () => {
      const r1 = await request(app)
        .post('/api/colors')
        .set('Authorization', `Bearer ${token}`)
        .send({});
      expect(r1.status).toBe(400);

      const r2 = await request(app)
        .post('/api/colors')
        .set('Authorization', `Bearer ${token}`)
        .send({ name_cz: 'Only Name' });
      expect(r2.status).toBe(400);
    });

    it('allows EN fields to be optional', async () => {
      const res = await request(app)
        .post('/api/colors')
        .set('Authorization', `Bearer ${token}`)
        .send({ name_cz: 'CZ Only', slug: 'cz-only', hex_code: '#FFF' });
      expect(res.status).toBe(201);
      expect(res.body.name_en).toBe('');
    });
  });

  describe('Product validation', () => {
    it('requires title_cz', async () => {
      const res = await request(app)
        .post('/api/products')
        .set('Authorization', `Bearer ${token}`)
        .send({ price_czk: 100 });
      expect(res.status).toBe(400);
    });

    it('allows optional EN fields', async () => {
      const res = await request(app)
        .post('/api/products')
        .set('Authorization', `Bearer ${token}`)
        .send({ title_cz: 'CZ Only Product' });
      expect(res.status).toBe(201);
      expect(res.body.product.title_en).toBe('');
    });

    it('generates slug from title_cz when not provided', async () => {
      const res = await request(app)
        .post('/api/products')
        .set('Authorization', `Bearer ${token}`)
        .send({ title_cz: 'My Cool Product' });
      expect(res.status).toBe(201);
      expect(res.body.product.slug).toMatch(/my-cool-product/);
    });

    it('rejects product type in use deletion (enforced by route)', async () => {
      const ptRes = await request(app)
        .post('/api/product-types')
        .set('Authorization', `Bearer ${token}`)
        .send({ name_cz: 'Protected Type', slug: 'protected-type' });
      const ptId = ptRes.body.id;

      await request(app)
        .post('/api/products')
        .set('Authorization', `Bearer ${token}`)
        .send({ title_cz: 'Using Product', product_type_id: ptId });

      const delRes = await request(app)
        .delete(`/api/product-types/${ptId}`)
        .set('Authorization', `Bearer ${token}`);
      expect(delRes.status).toBe(400);
      expect(delRes.body.error).toContain('in use');
    });
  });

  describe('Set validation', () => {
    it('requires title_cz', async () => {
      const res = await request(app)
        .post('/api/sets')
        .set('Authorization', `Bearer ${token}`)
        .send({});
      expect(res.status).toBe(400);
    });

    it('generates slug from title_cz', async () => {
      const res = await request(app)
        .post('/api/sets')
        .set('Authorization', `Bearer ${token}`)
        .send({ title_cz: 'Validation Set' });
      expect(res.status).toBe(201);
      expect(res.body.set.slug).toMatch(/validation-set/);
    });
  });
});
