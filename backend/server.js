import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import path from 'path';
import { fileURLToPath } from 'url';
import { initDatabase } from './database.js';
import { logger } from './logger.js';
import { requestLogger } from './middleware/request-logger.js';

import authRoutes              from './routes/auth.js';
import usersRoutes             from './routes/users.js';
import categoriesRoutes        from './routes/categories.js';
import colorsRoutes            from './routes/colors.js';
import productTypesRoutes      from './routes/product-types.js';
import difficultyLevelsRoutes  from './routes/difficulty_levels.js';
import tagsRoutes              from './routes/tags.js';
import productsRoutes          from './routes/products.js';
import projectsRoutes          from './routes/projects.js';
import setsRoutes              from './routes/sets.js';
import variantsRoutes          from './routes/variants.js';
import digitalPatternsRoutes   from './routes/digital_patterns.js';
import postsRoutes             from './routes/posts.js';
import pagesRoutes             from './routes/pages.js';
import menuRoutes              from './routes/menu.js';
import videosRoutes            from './routes/videos.js';
import newsletterRoutes        from './routes/newsletter.js';
import galleryRoutes           from './routes/gallery.js';
import uploadsRoutes           from './routes/uploads.js';
import ordersRoutes            from './routes/orders.js';
import deliveryRoutes          from './routes/delivery.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = process.env.PORT || 3001;

logger.info('server_starting', { service: 'vevaticce', port: PORT });

const initWithTimeout = Promise.race([
  initDatabase(),
  new Promise((_, reject) =>
    setTimeout(() => reject(new Error('Database initialization timeout')), 35000)
  )
]);

initWithTimeout
  .catch(err => {
    logger.warn('db_init_failed', { error_message: err.message });
  })
  .finally(() => {
    if (!process.env.JWT_SECRET) {
      logger.warn('jwt_secret_missing', { message: 'JWT_SECRET not set — using insecure default. Set a strong secret before deploying.' });
    }

    app.disable('x-powered-by');

    const allowedOrigin = process.env.ALLOWED_ORIGIN || `http://localhost:${PORT}`;
    app.use(cors({ origin: allowedOrigin, credentials: true }));

    app.use(helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc:  ["'self'", "'unsafe-inline'"],
          scriptSrcAttr: ["'unsafe-inline'"],
          styleSrc:   ["'self'", "'unsafe-inline'", 'https://cdnjs.cloudflare.com', 'https://fonts.googleapis.com'],
          fontSrc:    ["'self'", 'https://cdnjs.cloudflare.com', 'https://fonts.gstatic.com'],
          imgSrc:     ["'self'", 'data:', 'https://i.ytimg.com', 'https://*.neon.tech'],
          frameSrc:   ["'self'", 'https://www.youtube-nocookie.com'],
          connectSrc: ["'self'"],
        },
      },
      crossOriginEmbedderPolicy: false,
    }));

    app.use(express.json());
    app.use(express.urlencoded({ extended: true }));
    app.use(requestLogger);

    app.get('/health', (_req, res) => {
      res.status(200).json({ status: 'ok', timestamp: new Date().toISOString(), uptime: process.uptime() });
    });

    app.get('/', (_req, res) => { res.sendFile(path.join(__dirname, '../frontend/index.html')); });
    app.get('/admin', (_req, res) => { res.sendFile(path.join(__dirname, '../frontend/admin.html')); });
    app.get('/login', (_req, res) => { res.sendFile(path.join(__dirname, '../frontend/login.html')); });
    app.get('/register', (_req, res) => { res.sendFile(path.join(__dirname, '../frontend/register.html')); });
    app.get('/payment-success', (_req, res) => { res.sendFile(path.join(__dirname, '../frontend/payment-success.html')); });
    app.get('/checkout', (_req, res) => { res.sendFile(path.join(__dirname, '../frontend/index.html')); });

    app.use(express.static(path.join(__dirname, '../frontend'), {
      etag: true,
      lastModified: true,
      setHeaders: (res, filePath) => {
        if (/\.(png|jpg|jpeg|gif|webp|svg|woff2?|ttf|eot)$/i.test(filePath)) {
          res.setHeader('Cache-Control', 'public, max-age=2592000');
        } else if (/\.(css|js)$/i.test(filePath)) {
          res.setHeader('Cache-Control', 'public, max-age=3600');
        } else if (/\.html$/i.test(filePath)) {
          res.setHeader('Cache-Control', 'no-cache');
        }
      },
    }));

    app.use('/api/auth',              authRoutes);
    app.use('/api/users',             usersRoutes);
    app.use('/api/categories',        categoriesRoutes);
    app.use('/api/colors',            colorsRoutes);
    app.use('/api/difficulty-levels', difficultyLevelsRoutes);
    app.use('/api/tags',              tagsRoutes);
    app.use('/api/product-types',     productTypesRoutes);
    app.use('/api/products',          productsRoutes);
    app.use('/api/projects',          projectsRoutes);
    app.use('/api/sets',             setsRoutes);
    app.use('/api/variants',         variantsRoutes);
    app.use('/api/digital-patterns',  digitalPatternsRoutes);
    app.use('/api/posts',             postsRoutes);
    app.use('/api/pages',             pagesRoutes);
    app.use('/api/menu',              menuRoutes);
    app.use('/api/videos',            videosRoutes);
    app.use('/api/newsletter',        newsletterRoutes);
    app.use('/api/gallery',           galleryRoutes);
    app.use('/api/uploads',           uploadsRoutes);
    app.use('/api/upload',            uploadsRoutes);
    app.use('/api/orders',            ordersRoutes);
    app.use('/api/delivery',          deliveryRoutes);

    app.get('/shop', (_req, res) => { res.sendFile(path.join(__dirname, '../frontend/index.html')); });
    app.get('/projects', (_req, res) => { res.sendFile(path.join(__dirname, '../frontend/index.html')); });
    app.get('/learn', (_req, res) => { res.sendFile(path.join(__dirname, '../frontend/index.html')); });
    app.get('/blog', (_req, res) => { res.sendFile(path.join(__dirname, '../frontend/index.html')); });
    app.get('/about', (_req, res) => { res.sendFile(path.join(__dirname, '../frontend/index.html')); });
    app.get('/contact', (_req, res) => { res.sendFile(path.join(__dirname, '../frontend/index.html')); });

    app.get('/en', (_req, res) => {
      res.sendFile(path.join(__dirname, '../frontend/public.html'));
    });

    app.get('*', (_req, res) => {
      res.sendFile(path.join(__dirname, '../frontend/index.html'));
    });

    app.use((err, req, res, _next) => {
      logger.fromError('unhandled_request_error', err, { method: req.method, path: req.path });
      res.status(500).json({ error: 'Internal server error' });
    });

    const server = app.listen(PORT, () => {
      logger.info('server_ready', { port: PORT, admin: `http://localhost:${PORT}/admin` });
    });

    server.on('error', (err) => {
      if (err.code === 'EADDRINUSE') {
        logger.fatal('port_in_use', { port: PORT });
        process.exit(1);
      } else {
        logger.fromError('server_error', err);
        throw err;
      }
    });

    let isShuttingDown = false;
    function gracefulShutdown(signal) {
      if (isShuttingDown) return;
      isShuttingDown = true;
      logger.info('shutdown_started', { signal });
      server.close(() => {
        logger.info('shutdown_complete', { signal });
        process.exit(0);
      });
      setTimeout(() => {
        logger.fatal('shutdown_forced', { signal });
        process.exit(1);
      }, 30000).unref();
    }

    process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
    process.on('SIGINT', () => gracefulShutdown('SIGINT'));
    process.on('unhandledRejection', (reason) => {
      logger.fromError('unhandled_rejection', reason instanceof Error ? reason : new Error(String(reason)));
    });
    process.on('uncaughtException', (err) => {
      logger.fromError('uncaught_exception', err);
      process.exit(1);
    });
  });
