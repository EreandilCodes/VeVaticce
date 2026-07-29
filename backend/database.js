import pg from 'pg';
import sqlite3 from 'sqlite3';
import bcrypt from 'bcrypt';
import crypto from 'crypto';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { logger } from './logger.js';

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const isPostgres = process.env.DB_PROVIDER === 'postgres';
logger.info('db_mode', { provider: isPostgres ? 'PostgreSQL' : 'SQLite' });
const pk = isPostgres ? 'SERIAL PRIMARY KEY' : 'INTEGER PRIMARY KEY AUTOINCREMENT';

function createPgDb() {
  const { Pool } = pg;
  const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false
  });
  pool.on('error', (err) => logger.fromError('pg_pool_error', err));

  function convertPlaceholders(sql) {
    let index = 0;
    return sql.replace(/\?/g, () => `$${++index}`);
  }

  return {
    _pool: pool,
    exec: async (sql) => { await pool.query(sql); },
    prepare: (sql) => {
      const isInsert = /^\s*INSERT/i.test(sql);
      const pgSql = convertPlaceholders(sql);
      const pgSqlRun = isInsert && !/RETURNING/i.test(sql)
        ? pgSql.replace(/;?\s*$/, '') + ' RETURNING id'
        : pgSql;

      return {
        run: async (...params) => {
          const result = await pool.query(pgSqlRun, params);
          return {
            lastInsertRowid: isInsert ? result.rows[0]?.id : undefined,
            changes: result.rowCount
          };
        },
        get: async (...params) => {
          const result = await pool.query(pgSql, params);
          return result.rows[0];
        },
        all: async (...params) => {
          const result = await pool.query(pgSql, params);
          return result.rows;
        }
      };
    }
  };
}

function createSqliteDb() {
  const dbPath = process.env.SQLITE_PATH === ':memory:'
    ? ':memory:'
    : process.env.SQLITE_PATH
      ? path.resolve(process.env.SQLITE_PATH)
      : path.join(__dirname, 'vevaticce.db');

  const sqliteDb = new sqlite3.Database(dbPath, (err) => {
    if (err) { logger.fromError('sqlite_open_failed', err, { path: dbPath }); throw err; }
    logger.info('sqlite_opened', { path: dbPath });
  });
  sqliteDb.configure('busyTimeout', 30000);

  return {
    exec: (sql) => new Promise((resolve, reject) => {
      sqliteDb.exec(sql, (err) => err ? reject(err) : resolve());
    }),
    prepare: (sql) => {
      const stmt = sqliteDb.prepare(sql);
      return {
        run: (...params) => new Promise((resolve, reject) => {
          stmt.run(...params, function(err) {
            if (err) reject(err);
            else resolve({ lastInsertRowid: this.lastID, changes: this.changes });
          });
        }),
        get: (...params) => new Promise((resolve, reject) => {
          stmt.get(...params, (err, row) => err ? reject(err) : resolve(row));
        }),
        all: (...params) => new Promise((resolve, reject) => {
          stmt.all(...params, (err, rows) => err ? reject(err) : resolve(rows));
        })
      };
    }
  };
}

const db = isPostgres ? createPgDb() : createSqliteDb();

export async function initDatabase() {
  logger.info('db_init_start', {});

  // ── users ──
  await db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id               ${pk},
      email            VARCHAR(255) UNIQUE NOT NULL,
      password_hash    VARCHAR(255) NOT NULL,
      first_name       VARCHAR(100),
      last_name        VARCHAR(100),
      role             VARCHAR(20) DEFAULT 'user',
      is_verified      BOOLEAN DEFAULT FALSE,
      status           VARCHAR(50) DEFAULT 'active',
      phone            VARCHAR(50),
      created_at       TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);
  logger.info('table_ready', { table: 'users' });

  // ── categories ──
  await db.exec(`
    CREATE TABLE IF NOT EXISTS categories (
      id             ${pk},
      parent_id      INTEGER,
      title_cz       VARCHAR(255) NOT NULL,
      title_en       VARCHAR(255) DEFAULT '',
      slug           VARCHAR(255) UNIQUE NOT NULL,
      description_cz TEXT,
      description_en TEXT,
      image_url      VARCHAR(255),
      display_order  INTEGER DEFAULT 0,
      is_active      BOOLEAN DEFAULT TRUE,
      created_at     TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at     TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);
  logger.info('table_ready', { table: 'categories' });

  // ── colors ──
  await db.exec(`
    CREATE TABLE IF NOT EXISTS colors (
      id            ${pk},
      name_cz       VARCHAR(100) NOT NULL,
      name_en       VARCHAR(100) DEFAULT '',
      slug          VARCHAR(100) UNIQUE NOT NULL,
      hex_code      VARCHAR(7),
      display_order INTEGER DEFAULT 0,
      is_active     BOOLEAN DEFAULT TRUE,
      created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);
  logger.info('table_ready', { table: 'colors' });

  // ── difficulty_levels ──
  await db.exec(`
    CREATE TABLE IF NOT EXISTS difficulty_levels (
      id           ${pk},
      name_cz      VARCHAR(100) NOT NULL,
      name_en      VARCHAR(100) NOT NULL,
      slug         VARCHAR(100) UNIQUE NOT NULL,
      display_order INTEGER DEFAULT 0,
      created_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);
  logger.info('table_ready', { table: 'difficulty_levels' });

  // ── tags ──
  await db.exec(`
    CREATE TABLE IF NOT EXISTS tags (
      id      ${pk},
      name_cz VARCHAR(100) NOT NULL,
      name_en VARCHAR(100) NOT NULL,
      slug    VARCHAR(100) UNIQUE NOT NULL
    )
  `);
  logger.info('table_ready', { table: 'tags' });

  // ── product_types ──
  await db.exec(`
    CREATE TABLE IF NOT EXISTS product_types (
      id            ${pk},
      name_cz       VARCHAR(100) NOT NULL,
      name_en       VARCHAR(100) DEFAULT '',
      slug          VARCHAR(100) UNIQUE NOT NULL,
      display_order INTEGER DEFAULT 0,
      is_active     BOOLEAN DEFAULT TRUE,
      created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);
  logger.info('table_ready', { table: 'product_types' });

  // ── products (generic shop products + sets + set_variants) ──
  await db.exec(`
    CREATE TABLE IF NOT EXISTS products (
      id              ${pk},
      type            VARCHAR(50) DEFAULT 'other',
      product_type_id INTEGER,
      category_id     INTEGER,
      title_cz        VARCHAR(255) NOT NULL,
      title_en        VARCHAR(255) DEFAULT '',
      slug            VARCHAR(255) UNIQUE NOT NULL,
      description_cz  TEXT,
      description_en  TEXT,
      price_czk       DECIMAL(10,2) DEFAULT 0,
      stock_quantity  INTEGER DEFAULT 0,
      sku             VARCHAR(255),
      image_url       VARCHAR(255),
      gallery_json    TEXT,
      delivery_type   TEXT DEFAULT 'physical',
      is_active       BOOLEAN DEFAULT TRUE,
      is_featured     BOOLEAN DEFAULT FALSE,
      created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (product_type_id) REFERENCES product_types(id)
    )
  `);
  logger.info('table_ready', { table: 'products' });

  // Migration: add product_type_id to existing products table if missing
  try {
    await db.exec('ALTER TABLE products ADD COLUMN product_type_id INTEGER REFERENCES product_types(id)');
    logger.info('migration_added', { column: 'product_type_id' });
  } catch (e) {
    // Column already exists — ignore
  }

  // ── product_colors junction ──
  await db.exec(`
    CREATE TABLE IF NOT EXISTS product_colors (
      product_id INTEGER NOT NULL,
      color_id   INTEGER NOT NULL,
      PRIMARY KEY (product_id, color_id),
      FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
      FOREIGN KEY (color_id) REFERENCES colors(id) ON DELETE CASCADE
    )
  `);
  logger.info('table_ready', { table: 'product_colors' });

  // ── sets / kits (extends products concept for crochet) ──
  await db.exec(`
    CREATE TABLE IF NOT EXISTS crochet_sets (
      id              ${pk},
      project_id      INTEGER,
      product_id      INTEGER,
      title_cz        VARCHAR(255) NOT NULL,
      title_en        VARCHAR(255) DEFAULT '',
      slug            VARCHAR(255) UNIQUE NOT NULL,
      description_cz  TEXT,
      description_en  TEXT,
      what_is_inside_cz TEXT,
      what_is_inside_en TEXT,
      difficulty_level_id INTEGER,
      estimated_time  VARCHAR(100),
      main_image      VARCHAR(255),
      gallery_json    TEXT,
      is_active       BOOLEAN DEFAULT TRUE,
      is_featured     BOOLEAN DEFAULT FALSE,
      created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);
  logger.info('table_ready', { table: 'crochet_sets' });

  // ── set_products junction ──
  await db.exec(`
    CREATE TABLE IF NOT EXISTS set_products (
      set_id     INTEGER NOT NULL,
      product_id INTEGER NOT NULL,
      PRIMARY KEY (set_id, product_id),
      FOREIGN KEY (set_id) REFERENCES crochet_sets(id) ON DELETE CASCADE,
      FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
    )
  `);
  logger.info('table_ready', { table: 'set_products' });

  // ── set_patterns junction ──
  await db.exec(`
    CREATE TABLE IF NOT EXISTS set_patterns (
      set_id     INTEGER NOT NULL,
      pattern_id INTEGER NOT NULL,
      PRIMARY KEY (set_id, pattern_id),
      FOREIGN KEY (set_id) REFERENCES crochet_sets(id) ON DELETE CASCADE,
      FOREIGN KEY (pattern_id) REFERENCES digital_patterns(id) ON DELETE CASCADE
    )
  `);
  logger.info('table_ready', { table: 'set_patterns' });

  // ── set_variants ──
  await db.exec(`
    CREATE TABLE IF NOT EXISTS set_variants (
      id            ${pk},
      set_id        INTEGER NOT NULL,
      color_id      INTEGER,
      variant_name_cz VARCHAR(255),
      variant_name_en VARCHAR(255),
      sku           VARCHAR(255),
      price_czk     DECIMAL(10,2) DEFAULT 0,
      stock_quantity INTEGER DEFAULT 0,
      image_url     VARCHAR(255),
      is_active     BOOLEAN DEFAULT TRUE,
      created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);
  logger.info('table_ready', { table: 'set_variants' });

  // ── digital_patterns ──
  await db.exec(`
    CREATE TABLE IF NOT EXISTS digital_patterns (
      id              ${pk},
      project_id      INTEGER,
      product_id      INTEGER,
      title_cz        VARCHAR(255) NOT NULL,
      title_en        VARCHAR(255) DEFAULT '',
      slug            VARCHAR(255) UNIQUE NOT NULL,
      description_cz  TEXT,
      description_en  TEXT,
      file_url        VARCHAR(255),
      delivery_mode   TEXT DEFAULT 'manual',
      difficulty_level_id INTEGER,
      estimated_time  VARCHAR(100),
      is_active       BOOLEAN DEFAULT TRUE,
      created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);
  logger.info('table_ready', { table: 'digital_patterns' });

  // ── projects ──
  await db.exec(`
    CREATE TABLE IF NOT EXISTS projects (
      id              ${pk},
      title_cz        VARCHAR(255) NOT NULL,
      title_en        VARCHAR(255) DEFAULT '',
      slug            VARCHAR(255) UNIQUE NOT NULL,
      description_cz  TEXT,
      description_en  TEXT,
      main_image      VARCHAR(255),
      gallery_json    TEXT,
      difficulty_level_id INTEGER,
      estimated_time  VARCHAR(100),
      project_type_id INTEGER,
      season          VARCHAR(50),
      is_active       BOOLEAN DEFAULT TRUE,
      is_featured     BOOLEAN DEFAULT FALSE,
      display_order   INTEGER DEFAULT 0,
      created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);
  logger.info('table_ready', { table: 'projects' });

  // ── videos ──
  await db.exec(`
    CREATE TABLE IF NOT EXISTS videos (
      id              ${pk},
      project_id      INTEGER,
      title_cz        VARCHAR(255) NOT NULL,
      title_en        VARCHAR(255),
      description_cz  TEXT,
      description_en  TEXT,
      youtube_url     TEXT,
      youtube_id      TEXT,
      display_order   INTEGER DEFAULT 0,
      is_active       BOOLEAN DEFAULT TRUE,
      created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);
  logger.info('table_ready', { table: 'videos' });

  // ── posts ──
  await db.exec(`
    CREATE TABLE IF NOT EXISTS posts (
      id           ${pk},
      title_cz        VARCHAR(255) NOT NULL,
      title_en        VARCHAR(255) DEFAULT '',
      slug            VARCHAR(255) UNIQUE NOT NULL,
      content_cz   TEXT,
      content_en   TEXT,
      excerpt_cz   TEXT,
      excerpt_en   TEXT,
      image_url    VARCHAR(255),
      is_published BOOLEAN DEFAULT FALSE,
      published_at TIMESTAMP,
      tags_json    TEXT,
      related_project_id INTEGER,
      related_set_id     INTEGER,
      created_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);
  logger.info('table_ready', { table: 'posts' });

  // ── page_content ──
  await db.exec(`
    CREATE TABLE IF NOT EXISTS page_content (
      id               ${pk},
      section_key      VARCHAR(50) UNIQUE NOT NULL,
      section_title    VARCHAR(255) NOT NULL,
      content          TEXT,
      section_title_cz VARCHAR(255) NOT NULL DEFAULT '',
      section_title_en VARCHAR(255) NOT NULL DEFAULT '',
      content_cz       TEXT DEFAULT '',
      content_en       TEXT DEFAULT '',
      image_url        VARCHAR(255),
      display_order    INTEGER DEFAULT 0,
      is_active        BOOLEAN DEFAULT TRUE,
      created_at       TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at       TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Bilingual migration: backfill _cz columns from legacy single fields
  await db.prepare(
    `UPDATE page_content SET section_title_cz = section_title WHERE section_title_cz = ''`
  ).run();
  await db.prepare(
    `UPDATE page_content SET content_cz = content WHERE content_cz = '' AND content IS NOT NULL`
  ).run();

  const defaultSections = [
    { key: 'hero',            title_cz: 'Hero',            title_en: 'Hero',            order: 1 },
    { key: 'about',           title_cz: 'O nás',           title_en: 'About Us',        order: 2 },
    { key: 'how_it_works',    title_cz: 'Jak to funguje',  title_en: 'How It Works',    order: 3 },
    { key: 'contact',         title_cz: 'Kontakt',         title_en: 'Contact Us',      order: 4 },
    { key: 'footer',          title_cz: 'Zápatí',          title_en: 'Footer',          order: 5 }
  ];
  for (const s of defaultSections) {
    const existing = await db.prepare('SELECT id, section_title_cz FROM page_content WHERE section_key = ?').get(s.key);
    if (!existing) {
      await db.prepare(
        `INSERT INTO page_content (section_key, section_title, section_title_cz, section_title_en, display_order, content)
         VALUES (?, ?, ?, ?, ?, ?)`
      ).run(s.key, s.title_cz, s.title_cz, s.title_en, s.order, '');
    }
  }
  logger.info('table_ready', { table: 'page_content' });

  // ── menu_items ──
  await db.exec(`
    CREATE TABLE IF NOT EXISTS menu_items (
      id                  ${pk},
      menu_key            VARCHAR(50) UNIQUE NOT NULL,
      label_cz            VARCHAR(255) NOT NULL,
      label_en            VARCHAR(255) DEFAULT '',
      href                VARCHAR(255) NOT NULL,
      icon                VARCHAR(50),
      display_order       INTEGER DEFAULT 0,
      is_active           BOOLEAN DEFAULT TRUE,
      show_when_logged_in BOOLEAN DEFAULT NULL,
      created_at          TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at          TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);

  const defaultMenuItems = [
    { key: 'home',         label_cz: 'Domů',           label_en: 'Home',         href: '#home',          icon: null,               order: 1,  show_when: null },
    { key: 'shop',         label_cz: 'Obchod',         label_en: 'Shop',         href: '#shop',          icon: null,               order: 2,  show_when: null },
    { key: 'projects',     label_cz: 'Projekty',       label_en: 'Projects',     href: '#projects',      icon: null,               order: 3,  show_when: null },
    { key: 'learn',        label_cz: 'Nauč se háčkovat', label_en: 'Learn',      href: '#learn',         icon: null,               order: 4,  show_when: null },
    { key: 'blog',         label_cz: 'Blog',           label_en: 'Blog',         href: '#blog',          icon: null,               order: 5,  show_when: null },
    { key: 'about',        label_cz: 'O nás',          label_en: 'About',        href: '#about',         icon: null,               order: 6,  show_when: null },
    { key: 'login',        label_cz: 'Přihlásit se',   label_en: 'Login',        href: '/login',         icon: 'fa-sign-in-alt',   order: 7,  show_when: false },
    { key: 'register',     label_cz: 'Registrovat',    label_en: 'Register',     href: '/register',      icon: 'fa-user-plus',     order: 8,  show_when: false },
    { key: 'cart',         label_cz: 'Košík',          label_en: 'Cart',         href: '#cart',          icon: 'fa-shopping-cart', order: 9,  show_when: true  },
    { key: 'my_account',   label_cz: 'Můj účet',       label_en: 'My Account',   href: '/user',          icon: 'fa-user',          order: 10, show_when: true  }
  ];
  for (const item of defaultMenuItems) {
    await db.prepare(
      `INSERT INTO menu_items (menu_key, label_cz, label_en, href, icon, display_order, show_when_logged_in)
       VALUES (?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT (menu_key) DO NOTHING`
    ).run(item.key, item.label_cz, item.label_en, item.href, item.icon, item.order, item.show_when);
  }
  logger.info('table_ready', { table: 'menu_items' });

  // ── email_outbox ──
  await db.exec(`
    CREATE TABLE IF NOT EXISTS email_outbox (
      id               ${pk},
      event_type       VARCHAR(50) NOT NULL,
      to_email         VARCHAR(255) NOT NULL,
      subject          TEXT NOT NULL,
      body_text        TEXT,
      body_html        TEXT,
      related_order_ids TEXT,
      status           VARCHAR(20) DEFAULT 'pending',
      error            TEXT,
      sent_at          TIMESTAMP,
      created_at       TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);
  logger.info('table_ready', { table: 'email_outbox' });

  // ── newsletter_subscriptions ──
  await db.exec(`
    CREATE TABLE IF NOT EXISTS newsletter_subscriptions (
      id                   ${pk},
      user_id              INTEGER,
      email                TEXT NOT NULL UNIQUE,
      status               TEXT NOT NULL DEFAULT 'pending',
      language             TEXT DEFAULT 'cz',
      consent_text_version TEXT,
      consent_at           TIMESTAMP,
      consent_source       TEXT,
      ip                   TEXT,
      user_agent           TEXT,
      double_opt_in_token  TEXT UNIQUE,
      token_expires_at     TIMESTAMP,
      confirmed_at         TIMESTAMP,
      unsubscribed_at      TIMESTAMP,
      unsubscribe_token    TEXT,
      created_at           TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at           TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id)
    )
  `);
  logger.info('table_ready', { table: 'newsletter_subscriptions' });

  // ── delivery_methods ──
  await db.exec(`
    CREATE TABLE IF NOT EXISTS delivery_methods (
      id            ${pk},
      name_cz       TEXT NOT NULL,
      name_en       TEXT,
      price         DECIMAL(10,2) NOT NULL DEFAULT 0,
      is_active     BOOLEAN DEFAULT TRUE,
      display_order INTEGER DEFAULT 0,
      created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);
  const existingDelivery = await db.prepare('SELECT id FROM delivery_methods LIMIT 1').get();
  if (!existingDelivery) {
    await db.prepare('INSERT INTO delivery_methods (name_cz, name_en, price, is_active, display_order) VALUES (?, ?, ?, ?, ?)').run('Zásilkovna', 'Zásilkovna', 90, 1, 0);
  }
  logger.info('table_ready', { table: 'delivery_methods' });

  // ── orders ──
  await db.exec(`
    CREATE TABLE IF NOT EXISTS orders (
      id                      ${pk},
      user_id                 INTEGER,
      guest_email             VARCHAR(255),
      guest_phone             VARCHAR(50),
      total_price             DECIMAL(10,2) NOT NULL,
      status                  VARCHAR(50) DEFAULT 'pending',
      payment_status          VARCHAR(50) DEFAULT 'pending',
      delivery_method_id      INTEGER,
      delivery_price          DECIMAL(10,2) DEFAULT 0,
      shipping_address_json   TEXT,
      digital_delivery_status TEXT DEFAULT 'pending',
      invoice_reference       TEXT,
      gopay_payment_id        TEXT,
      gopay_state             TEXT,
      paid_at                 TIMESTAMP,
      created_at              TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at              TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);
  logger.info('table_ready', { table: 'orders' });

  // ── order_items ──
  await db.exec(`
    CREATE TABLE IF NOT EXISTS order_items (
      id           ${pk},
      order_id     INTEGER NOT NULL,
      product_id   INTEGER,
      set_variant_id INTEGER,
      product_type VARCHAR(50) DEFAULT 'product',
      quantity     INTEGER DEFAULT 1,
      unit_price   DECIMAL(10,2) NOT NULL,
      total_price  DECIMAL(10,2) NOT NULL,
      created_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);
  logger.info('table_ready', { table: 'order_items' });

  // ── gallery_folders ──
  await db.exec(`
    CREATE TABLE IF NOT EXISTS gallery_folders (
      id            ${pk},
      name_cz       TEXT NOT NULL,
      name_en       TEXT,
      slug          TEXT UNIQUE,
      parent_id     INTEGER,
      display_order INTEGER DEFAULT 0,
      created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (parent_id) REFERENCES gallery_folders(id)
    )
  `);
  logger.info('table_ready', { table: 'gallery_folders' });

  // ── gallery_images ──
  await db.exec(`
    CREATE TABLE IF NOT EXISTS gallery_images (
      id             ${pk},
      folder_id      INTEGER,
      image_url      TEXT NOT NULL,
      identifier     TEXT UNIQUE NOT NULL,
      title_cz       TEXT,
      title_en       TEXT,
      description_cz TEXT,
      description_en TEXT,
      tags           TEXT,
      display_order  INTEGER DEFAULT 0,
      created_at     TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at     TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (folder_id) REFERENCES gallery_folders(id)
    )
  `);
  logger.info('table_ready', { table: 'gallery_images' });

  // ── Seed default data ──
  await seedDefaultData();

  logger.info('db_init_complete', {});
}

async function seedDefaultData() {
  // Seed difficulty levels
  const existingDifficulties = await db.prepare('SELECT COUNT(*) as count FROM difficulty_levels').get();
  if (existingDifficulties.count === 0) {
    const difficulties = [
      { name_cz: 'Začátečník', name_en: 'Beginner', slug: 'beginner', order: 1 },
      { name_cz: 'Jednoduché', name_en: 'Easy', slug: 'easy', order: 2 },
      { name_cz: 'Pokročilé', name_en: 'Intermediate', slug: 'intermediate', order: 3 },
      { name_cz: 'Pokročilí', name_en: 'Advanced', slug: 'advanced', order: 4 }
    ];
    for (const d of difficulties) {
      await db.prepare(
        'INSERT INTO difficulty_levels (name_cz, name_en, slug, display_order) VALUES (?, ?, ?, ?)'
      ).run(d.name_cz, d.name_en, d.slug, d.order);
    }
    logger.info('seeded', { table: 'difficulty_levels', count: difficulties.length });
  }

  // Seed colors
  const existingColors = await db.prepare('SELECT COUNT(*) as count FROM colors').get();
  if (existingColors.count === 0) {
    const colorData = [
      { name_cz: 'Bílá', name_en: 'White', slug: 'white', hex: '#FFFFFF' },
      { name_cz: 'Žlutá', name_en: 'Yellow', slug: 'yellow', hex: '#FFD700' },
      { name_cz: 'Oranžová', name_en: 'Orange', slug: 'orange', hex: '#FFA500' },
      { name_cz: 'Červená', name_en: 'Red', slug: 'red', hex: '#DC143C' },
      { name_cz: 'Růžová', name_en: 'Pink', slug: 'pink', hex: '#FF69B4' },
      { name_cz: 'Fialová', name_en: 'Purple', slug: 'purple', hex: '#800080' },
      { name_cz: 'Modrá', name_en: 'Blue', slug: 'blue', hex: '#0000FF' },
      { name_cz: 'Zelená', name_en: 'Green', slug: 'green', hex: '#008000' },
      { name_cz: 'Béžová', name_en: 'Beige', slug: 'beige', hex: '#F5F5DC' },
      { name_cz: 'Hnědá', name_en: 'Brown', slug: 'brown', hex: '#8B4513' },
      { name_cz: 'Šedá', name_en: 'Grey', slug: 'grey', hex: '#808080' },
      { name_cz: 'Černá', name_en: 'Black', slug: 'black', hex: '#000000' },
      { name_cz: 'Duha', name_en: 'Rainbow', slug: 'rainbow', hex: '#FF0000' },
      { name_cz: 'Smíšené barvy', name_en: 'Mixed colors', slug: 'mixed-colors', hex: '#CCCCCC' },
      { name_cz: 'Cream', name_en: 'Cream', slug: 'cream', hex: '#FFFDD0' },
      { name_cz: 'Mint', name_en: 'Mint', slug: 'mint', hex: '#98FF98' },
      { name_cz: 'Ochre', name_en: 'Ochre', slug: 'ochre', hex: '#CC7722' },
      { name_cz: 'Magenta', name_en: 'Magenta', slug: 'magenta', hex: '#FF00FF' },
      { name_cz: 'Tyrkysová', name_en: 'Turquoise', slug: 'turquoise', hex: '#40E0D0' }
    ];
    for (const c of colorData) {
      await db.prepare(
        'INSERT INTO colors (name_cz, name_en, slug, hex_code) VALUES (?, ?, ?, ?)'
      ).run(c.name_cz, c.name_en, c.slug, c.hex);
    }
    logger.info('seeded', { table: 'colors', count: colorData.length });
  }

  // Seed categories
  const existingCategories = await db.prepare('SELECT COUNT(*) as count FROM categories').get();
  if (existingCategories.count === 0) {
    const categories = [
      { title_cz: 'Sady / Sety', title_en: 'Sets / Kits', slug: 'sets' },
      { title_cz: 'Digitální vzory', title_en: 'Digital Patterns', slug: 'digital-patterns' },
      { title_cz: 'Materiály', title_en: 'Materials', slug: 'materials' },
      { title_cz: 'Nářadí', title_en: 'Tools', slug: 'tools' },
      { title_cz: 'Dárky', title_en: 'Gifts', slug: 'gifts' }
    ];
    for (const c of categories) {
      await db.prepare(
        'INSERT INTO categories (title_cz, title_en, slug) VALUES (?, ?, ?)'
      ).run(c.title_cz, c.title_en, c.slug);
    }
    logger.info('seeded', { table: 'categories', count: categories.length });
  }

  // Seed product types
  const existingTypes = await db.prepare('SELECT COUNT(*) as count FROM product_types').get();
  if (existingTypes.count === 0) {
    const types = [
      { name_cz: 'Příze', name_en: 'Yarn', slug: 'yarn', order: 1 },
      { name_cz: 'Háčky', name_en: 'Hooks', slug: 'hooks', order: 2 },
      { name_cz: 'Jehlice', name_en: 'Needles', slug: 'needles', order: 3 },
      { name_cz: 'Nářadí', name_en: 'Tools', slug: 'tools', order: 4 },
      { name_cz: 'Doplňky', name_en: 'Accessories', slug: 'accessories', order: 5 },
      { name_cz: 'Vzory', name_en: 'Patterns', slug: 'patterns', order: 6 },
      { name_cz: 'Ostatní', name_en: 'Other', slug: 'other', order: 99 }
    ];
    for (const t of types) {
      await db.prepare(
        'INSERT INTO product_types (name_cz, name_en, slug, display_order) VALUES (?, ?, ?, ?)'
      ).run(t.name_cz, t.name_en, t.slug, t.order);
    }
    logger.info('seeded', { table: 'product_types', count: types.length });
  }

  // Migration: backfill product_type_id from type text for existing products
  const productTypes = await db.prepare('SELECT id, slug FROM product_types').all();
  for (const pt of productTypes) {
    await db.prepare(
      'UPDATE products SET product_type_id = ? WHERE type = ? AND product_type_id IS NULL'
    ).run(pt.id, pt.slug);
  }

  // Seed superadmin
  const superadminEmail = 'superadmin@vevaticce.cz';
  const existingSuperadmin = await db.prepare('SELECT id FROM users WHERE email = ?').get(superadminEmail);
  if (!existingSuperadmin) {
    const hash = await bcrypt.hash('Vevaticce2026!', 10);
    await db.prepare(
      `INSERT INTO users (email, password_hash, first_name, last_name, role, is_verified)
       VALUES (?, ?, ?, ?, ?, ?)`
    ).run(superadminEmail, hash, 'Super', 'Admin', 'superadmin', true);
    logger.info('admin_seeded', { email: superadminEmail });
    console.log(`✅ Superadmin seeded: ${superadminEmail} / Vevaticce2026!`);
  }

  // Seed admin
  const adminEmail = 'admin@vevaticce.cz';
  const existingAdmin = await db.prepare('SELECT id FROM users WHERE email = ?').get(adminEmail);
  if (!existingAdmin) {
    const hash = await bcrypt.hash('admin123', 10);
    await db.prepare(
      `INSERT INTO users (email, password_hash, first_name, last_name, role, is_verified)
       VALUES (?, ?, ?, ?, ?, ?)`
    ).run(adminEmail, hash, 'Admin', 'User', 'admin', true);
    logger.info('admin_seeded', { email: adminEmail });
    console.log(`✅ Admin seeded: ${adminEmail} / admin123`);
  }
}

export default db;
