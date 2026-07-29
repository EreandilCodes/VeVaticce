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
- **Admin panel** — Manage pages, projects, sets, products, categories, colors, product types, digital patterns, videos, posts, media, orders, users, newsletter, menu
- **Product Types** — Extensible type system (yarn, hooks, tools, accessories, etc.). Admin-managed CRUD with delete protection.
- **Product Colors** — Normalized M:N via `product_colors` junction. Multi-select with "No Color" mutual exclusion.
- **Sets / Kits** — Sets composed of products + patterns with autocomplete search. Duplicate-free membership via junction tables.
- **Public site** — Homepage with featured sets, project types, color picker, blog preview, newsletter signup
- **Product system** — Generic products with type assignment + crochet sets with color variants + digital patterns
- **Order management** — Guest & registered checkout, mixed physical/digital orders, digital delivery status
- **Media library** — Image uploads with gallery picker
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
- `product_types`, `products`, `product_colors` (junction)
- `crochet_sets`, `set_products` (junction), `set_patterns` (junction), `set_variants`
- `digital_patterns`, `projects`, `videos`, `posts`
- `page_content`, `menu_items`, `orders`, `order_items`, `newsletter_subscriptions`, `delivery_methods`
- `gallery_folders`, `gallery_images`

### Key Relationships

- **Products → Colors**: M:N via `product_colors` (product_id, color_id). ON DELETE CASCADE both sides.
- **Sets → Products**: M:N via `set_products` (set_id, product_id). ON DELETE CASCADE.
- **Sets → Patterns**: M:N via `set_patterns` (set_id, pattern_id). ON DELETE CASCADE.
- **Products → Product Types**: N:1 via `products.product_type_id` → `product_types.id`.

## Default Credentials

- **Superadmin**: `superadmin@vevaticce.cz` / `Vevaticce2026!`

## Development

All files are in `/home/inachis/VeVaticce`. Run tests with:

```bash
npm test                    # backend + frontend tests
npm run test:backend        # backend only
npm run test:frontend       # frontend only
npm run test:watch          # backend in watch mode
npm run test:coverage       # with coverage report
```

## License

Proprietary — Ve Vatičce brand.
