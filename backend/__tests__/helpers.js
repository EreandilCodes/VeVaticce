import express from 'express';
import request from 'supertest';
import { initDatabase } from '../database.js';
import bcrypt from 'bcrypt';

let _app = null;
let _token = null;

export async function createTestApp() {
  if (_app) return _app;
  await initDatabase();

  const app = express();
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  const { default: authRoutes } = await import('../routes/auth.js');
  const { default: productTypesRoutes } = await import('../routes/product-types.js');
  const { default: productsRoutes } = await import('../routes/products.js');
  const { default: colorsRoutes } = await import('../routes/colors.js');
  const { default: setsRoutes } = await import('../routes/sets.js');
  const { default: digitalPatternsRoutes } = await import('../routes/digital_patterns.js');
  const { default: usersRoutes } = await import('../routes/users.js');
  const { default: categoriesRoutes } = await import('../routes/categories.js');
  const { default: difficultyLevelsRoutes } = await import('../routes/difficulty_levels.js');
  const { default: tagsRoutes } = await import('../routes/tags.js');
  const { default: projectsRoutes } = await import('../routes/projects.js');
  const { default: variantsRoutes } = await import('../routes/variants.js');
  const { default: postsRoutes } = await import('../routes/posts.js');
  const { default: pagesRoutes } = await import('../routes/pages.js');
  const { default: menuRoutes } = await import('../routes/menu.js');
  const { default: videosRoutes } = await import('../routes/videos.js');
  const { default: newsletterRoutes } = await import('../routes/newsletter.js');
  const { default: galleryRoutes } = await import('../routes/gallery.js');
  const { default: uploadsRoutes } = await import('../routes/uploads.js');
  const { default: ordersRoutes } = await import('../routes/orders.js');
  const { default: deliveryRoutes } = await import('../routes/delivery.js');

  app.use('/api/auth', authRoutes);
  app.use('/api/users', usersRoutes);
  app.use('/api/categories', categoriesRoutes);
  app.use('/api/colors', colorsRoutes);
  app.use('/api/difficulty-levels', difficultyLevelsRoutes);
  app.use('/api/tags', tagsRoutes);
  app.use('/api/product-types', productTypesRoutes);
  app.use('/api/products', productsRoutes);
  app.use('/api/projects', projectsRoutes);
  app.use('/api/sets', setsRoutes);
  app.use('/api/variants', variantsRoutes);
  app.use('/api/digital-patterns', digitalPatternsRoutes);
  app.use('/api/posts', postsRoutes);
  app.use('/api/pages', pagesRoutes);
  app.use('/api/menu', menuRoutes);
  app.use('/api/videos', videosRoutes);
  app.use('/api/newsletter', newsletterRoutes);
  app.use('/api/gallery', galleryRoutes);
  app.use('/api/uploads', uploadsRoutes);
  app.use('/api/upload', uploadsRoutes);
  app.use('/api/orders', ordersRoutes);
  app.use('/api/delivery', deliveryRoutes);

  _app = app;
  return app;
}

export async function getAdminToken(app) {
  if (_token) return _token;
  const res = await request(app)
    .post('/api/auth/login')
    .send({ email: 'superadmin@vevaticce.cz', password: 'Vevaticce2026!' });
  _token = res.body.token;
  return _token;
}

export function authHeader(token) {
  return { Authorization: `Bearer ${token}` };
}

export async function asAdmin(request) {
  const token = await getAdminToken(request.app || _app);
  return request.set('Authorization', `Bearer ${token}`);
}

export async function seedProductType(app, overrides = {}) {
  const token = await getAdminToken(app);
  const res = await request(app)
    .post('/api/product-types')
    .set('Authorization', `Bearer ${token}`)
    .send({ name_cz: 'Test Type', name_en: 'Test Type', slug: 'test-type', ...overrides });
  return res.body;
}

export async function seedColor(app, overrides = {}) {
  const token = await getAdminToken(app);
  const res = await request(app)
    .post('/api/colors')
    .set('Authorization', `Bearer ${token}`)
    .send({ name_cz: 'Test Color', name_en: 'Test Color', slug: 'test-color', hex_code: '#FF0000', ...overrides });
  return res.body;
}

export async function seedProduct(app, overrides = {}) {
  const token = await getAdminToken(app);
  const res = await request(app)
    .post('/api/products')
    .set('Authorization', `Bearer ${token}`)
    .send({ title_cz: 'Test Product', price_czk: 100, stock_quantity: 10, ...overrides });
  return res.body;
}

export async function seedPattern(app, overrides = {}) {
  const token = await getAdminToken(app);
  const res = await request(app)
    .post('/api/digital-patterns')
    .set('Authorization', `Bearer ${token}`)
    .send({ title_cz: 'Test Pattern', ...overrides });
  return res.body;
}

export async function seedSet(app, overrides = {}) {
  const token = await getAdminToken(app);
  const res = await request(app)
    .post('/api/sets')
    .set('Authorization', `Bearer ${token}`)
    .send({ title_cz: 'Test Set', ...overrides });
  return res.body;
}
