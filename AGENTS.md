# Ve Vatičce — Agent Implementation Guide

## Overview

Full-stack bilingual (CZ/EN) e-commerce and content platform for the crochet brand **Ve Vatičce**.
Built atop KanjoWin architecture — all car-competition logic removed and replaced with project/kit/product-centric entities.
All files and changes are restricted to the `VeVaticce/` directory.

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Backend | Node.js + Express (ES Modules) |
| Database | SQLite (dev) / PostgreSQL (prod) |
| Auth | JWT (24h) + bcrypt (async) |
| Frontend | Vanilla JS (class-based), Custom CSS |
| Icons | Font Awesome |
| Fonts | Google Fonts (Cormorant Garamond, Inter, Caveat) |
| Uploads | Multer |

## Running

```bash
cd /home/inachis/VeVaticce
npm install       # once
npm start         # production
npm run dev       # development with nodemon
```

- **Homepage**: http://localhost:3001/
- **Admin**: http://localhost:3001/admin
- **Login**: http://localhost:3001/login
- **Register**: http://localhost:3001/register

## Database Schema

All tables created automatically on startup. Seed data: difficulty levels, colors, categories, superadmin.

- `users` — auth + roles (user/admin/dev/superadmin)
- `categories` — hierarchical product/project categories
- `colors` — color definitions with HEX codes
- `difficulty_levels` — crochet difficulty levels
- `tags` — content tags
- `products` — generic shop products (yarn, tools, etc.)
- `crochet_sets` — crochet kits linked to projects
- `set_variants` — color/material variants of sets
- `digital_patterns` — PDF/digital crochet instructions
- `projects` — central crochet projects
- `videos` — YouTube tutorials linked to projects
- `posts` — bilingual blog posts
- `page_content` — CMS page sections
- `menu_items` — navigation links
- `orders` + `order_items` — checkout + order management
- `newsletter_subscriptions` — double opt-in newsletter
- `delivery_methods` — shipping options
- `gallery_folders` / `gallery_images` — media library

## Backend Routes

| Endpoint | Description |
|----------|-------------|
| `POST /api/auth/register` | Register |
| `POST /api/auth/login` | Login |
| `GET /api/auth/me` | Current user |
| `GET /api/users` | List users (admin) |
| `PUT /api/users/:id/role` | Change role (admin) |
| `GET /api/categories` | List active categories |
| `GET /api/categories/admin/all` | All categories (admin) |
| `POST/PUT/DELETE /api/categories` | CRUD (admin) |
| `GET /api/colors` | List active colors |
| `GET /api/colors/admin/all` | All colors (admin) |
| `POST/PUT/DELETE /api/colors` | CRUD (admin) |
| `GET /api/difficulty-levels` | List difficulty levels |
| `POST/PUT/DELETE /api/difficulty-levels` | CRUD (admin) |
| `GET /api/tags` | List tags |
| `POST/PUT/DELETE /api/tags` | CRUD (admin) |
| `GET /api/products` | List products |
| `GET /api/products/admin/all` | All products (admin) |
| `POST/PUT/DELETE /api/products` | CRUD (admin) |
| `GET /api/projects` | List projects |
| `GET /api/projects/admin/all` | All projects (admin) |
| `POST/PUT/DELETE /api/projects` | CRUD (admin) |
| `GET /api/sets` | List sets |
| `GET /api/sets/admin/all` | All sets (admin) |
| `GET /api/sets/:id` | Single set |
| `POST/PUT/DELETE /api/sets` | CRUD (admin) |
| `GET /api/variants` | List variants |
| `GET /api/variants/admin/all` | All variants (admin) |
| `POST/PUT/DELETE /api/variants` | CRUD (admin) |
| `GET /api/digital-patterns` | List patterns |
| `GET /api/digital-patterns/admin/all` | All patterns (admin) |
| `POST/PUT/DELETE /api/digital-patterns` | CRUD (admin) |
| `GET /api/videos` | List active videos |
| `GET /api/videos/admin/all` | All videos (admin) |
| `POST/PUT/DELETE /api/videos` | CRUD (admin) |
| `GET /api/posts` | List active posts |
| `GET /api/posts/admin/all` | All posts (admin) |
| `POST/PUT/DELETE /api/posts` | CRUD (admin) |
| `GET /api/pages` | List active pages |
| `GET /api/pages/admin/all` | All pages (admin) |
| `POST/PUT/DELETE /api/pages` | CRUD (admin) |
| `GET /api/menu` | List active menu |
| `GET /api/menu/admin/all` | All menu items (admin) |
| `POST/PUT/DELETE /api/menu` | CRUD (admin) |
| `GET /api/newsletter/subscribers` | List subscribers |
| `POST /api/newsletter/subscribe` | Subscribe |
| `POST /api/newsletter/confirm` | Confirm double opt-in |
| `GET /api/orders` | List orders (admin) |
| `GET /api/orders/me` | Current user orders |
| `POST /api/orders` | Create order |
| `PUT /api/orders/:id/status` | Update status (admin) |
| `GET /api/orders/:id` | Order detail |
| `GET /api/delivery` | List active delivery methods |
| `GET /api/delivery/admin/all` | All delivery methods (admin) |
| `POST/PUT/DELETE /api/delivery` | CRUD (admin) |
| `GET /api/gallery/folders` | List folders |
| `GET /api/gallery/images` | List images |
| `POST /api/gallery/folders` | Create folder (admin) |
| `POST /api/gallery/images` | Create image entry (admin) |
| `POST /api/upload/image` | Upload image (admin) |
| `GET /api/uploads` | List uploads (admin) |

## CSS Classes (Design System)

### Buttons
- `.btn` — base button
- `.btn-primary` — rose CTA
- `.btn-secondary` — cream outline
- `.btn-olive` — olive dark
- `.btn-rose` — rose accent
- `.btn-ghost` — transparent outline
- `.btn-small / .btn-large` — sizes

### Cards
- `.card` — base card
- `.card-product` — product card with image, badge, price, color swatches
- `.category-card` — category card with image overlay title
- `.bento-card` — large rounded promo card
- `.promo-card` — dark/sage/rose promo block

### Utilities
- `.fade-in` / `.slide-up` — entrance animations
- `.hover-lift` — card hover lift
- `.image-zoom` — image hover zoom
- `.script-accent` — handwritten font for accents

## Default Credentials

- **Superadmin**: `superadmin@vevaticce.cz` / `Vevaticce2026!`

## Important Rules

1. Only modify files in `VeVaticce/` directory.
2. Do not modify `KanjoWin/` directory.
3. Backend and frontend share the same origin in dev (`localhost:3001`).
4. All API calls from frontend: `window.location.origin + '/api'`
5. Admin routes require `Bearer <token>` in `Authorization` header.
6. SQLite is used by default; set `DB_PROVIDER=postgres` for PostgreSQL.