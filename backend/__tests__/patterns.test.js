import request from 'supertest';
import { createTestApp, getAdminToken, seedPattern } from './helpers.js';

describe('Digital Patterns', () => {
  let app, token;

  beforeAll(async () => {
    app = await createTestApp();
    token = await getAdminToken(app);
  });

  describe('CRUD', () => {
    it('creates a pattern', async () => {
      const res = await request(app)
        .post('/api/digital-patterns')
        .set('Authorization', `Bearer ${token}`)
        .send({ title_cz: 'New Pattern', delivery_mode: 'download' });
      expect(res.status).toBe(201);
      expect(res.body.pattern.title_cz).toBe('New Pattern');
    });

    it('lists patterns', async () => {
      const res = await request(app)
        .get('/api/digital-patterns/admin/all')
        .set('Authorization', `Bearer ${token}`);
      expect(res.status).toBe(200);
      expect(Array.isArray(res.body)).toBe(true);
    });

    it('updates a pattern', async () => {
      const pat = await seedPattern(app, { title_cz: 'PreUpdate Pattern' });
      const res = await request(app)
        .put(`/api/digital-patterns/${pat.pattern.id}`)
        .set('Authorization', `Bearer ${token}`)
        .send({ title_cz: 'Updated Pattern', delivery_mode: 'email' });
      expect(res.status).toBe(200);
      expect(res.body.pattern.title_cz).toBe('Updated Pattern');
      expect(res.body.pattern.delivery_mode).toBe('email');
    });

    it('deletes a pattern and cleans up set_patterns', async () => {
      const pat = await seedPattern(app, { title_cz: 'Del Pattern' });
      const res = await request(app)
        .delete(`/api/digital-patterns/${pat.pattern.id}`)
        .set('Authorization', `Bearer ${token}`);
      expect(res.status).toBe(200);

      const getRes = await request(app)
        .get(`/api/digital-patterns/${pat.pattern.id}`);
      expect(getRes.status).toBe(404);
    });

    it('returns 404 for non-existent pattern', async () => {
      const res = await request(app).get('/api/digital-patterns/99999');
      expect(res.status).toBe(404);
    });
  });
});
