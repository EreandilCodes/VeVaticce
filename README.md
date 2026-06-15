# Ve Vatičce

A full-stack bilingual (CZ/EN) e-commerce and content platform for the crochet brand **Ve Vatičce**.

## Quick Start

```bash
npm install
npm start              # Production
npm run dev            # Development with nodemon
```

- **Public site**: http://localhost:3001/
- **Admin panel**: http://localhost:3001/admin
- **Login**: http://localhost:3001/login
- **Register**: http://localhost:3001/register

## Features

- **Bilingual system** — Czech (default) + English
- **Authentication** — JWT + bcrypt, roles: user/admin/dev/superadmin
- **Admin panel** — Manage pages, projects, sets, products, categories, colors, digital patterns, videos, posts, media, orders, users, newsletter, menu, settings
- **Public site** — Homepage with featured sets, project types, color picker, blog preview, newsletter signup
- **Product system** — Generic products + crochet sets with color variants + digital patterns
- **Order management** — Guest & registered checkout, mixed physical/digital orders, digital delivery status
- **Media library** — Drag & drop image uploads
- **Newsletter** — Double opt-in subscription

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Backend | Node.js + Express (ES Modules) |
| Database | SQLite (dev) / PostgreSQL (prod) |
| Auth | JWT (24h) + bcrypt |
| Frontend | Vanilla JS, Custom CSS |
| Icons | Font Awesome |

## Database

See `backend/database.js` for full schema. Key tables:
- `users`, `categories`, `colors`, `difficulty_levels`, `tags`
- `products`, `crochet_sets`, `set_variants`, `digital_patterns`, `projects`, `videos`, `posts`
- `page_content`, `menu_items`, `orders`, `order_items`, `newsletter_subscriptions`, `delivery_methods`
- `gallery_folders`, `gallery_images`

## Default Credentials

- **Superadmin**: `superadmin@vevaticce.cz` / `Vevaticce2026!`

## Development

All files are in `/home/inachis/VeVaticce`. Run tests with:

```bash
npm test
```

## License

Proprietary — Ve Vatičce brand.
