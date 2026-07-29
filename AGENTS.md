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

## Testing

```bash
npm test                    # backend + frontend tests
npm run test:backend        # backend only
npm run test:frontend       # frontend only
npm run test:watch          # backend in watch mode
npm run test:coverage       # with coverage report
```

Tests are organized:
- `backend/__tests__/` — integration tests via supertest, in-memory SQLite
- `frontend/__tests__/` — UI logic tests via jsdom

| File | Tests |
|------|-------|
| `product-types.test.js` | Type CRUD, validation, delete protection |
| `products.test.js` | Product CRUD, type assignment, multi-color, no-color |
| `colors.test.js` | Color CRUD, product-color assignment, cleanup on delete |
| `sets.test.js` | Set CRUD, product/pattern linking, duplicate prevention |
| `patterns.test.js` | Pattern CRUD, cleanup on delete |
| `validation.test.js` | Server-side validation for all entities |
| `admin-colors.test.js` | No Color vs color mutual exclusion |
| `admin-validation.test.js` | Required field rules for all sections |

## Database Schema

All tables created automatically on startup. Seed data: difficulty levels, colors, categories, product types, superadmin.

- `users` — auth + roles (user/admin/dev/superadmin)
- `categories` — hierarchical product/project categories
- `colors` — color definitions with HEX codes
- `difficulty_levels` — crochet difficulty levels
- `tags` — content tags
- `product_types` — product categories (yarn, hooks, tools, accessories, etc.). Not hardcoded. CRUD via admin.
- `products` — generic shop products. FK to `product_types`. Colors via `product_colors` junction.
- `product_colors` — M:N junction: product_id → color_id. ON DELETE CASCADE.
- `crochet_sets` — crochet kits. Products via `set_products`, patterns via `set_patterns` junctions.
- `set_products` — M:N junction: set_id → product_id. ON DELETE CASCADE.
- `set_patterns` — M:N junction: set_id → digital_patterns.id. ON DELETE CASCADE.
- `set_variants` — color/material variants of sets (SKU, price, stock per variant)
- `digital_patterns` — PDF/digital crochet instructions. FK to projects. Cleanup of `set_patterns` on delete.
- `projects` — central crochet projects
- `videos` — YouTube tutorials linked to projects
- `posts` — bilingual blog posts
- `page_content` — CMS page sections. Bilingual: has section_title_cz, section_title_en, content_cz, content_en in addition to legacy section_title and content. Backfill migration copies legacy values to _cz columns on startup.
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
| `POST/PUT/DELETE /api/products` | CRUD (admin). Accepts `color_ids[]` for multi-color. Deletes `product_colors` + `set_products` on cascade |
| `GET /api/product-types` | List active product types |
| `GET /api/product-types/admin/all` | All product types (admin) |
| `POST/PUT/DELETE /api/product-types` | CRUD (admin). Delete blocked if type in use |
| `GET /api/projects` | List projects |
| `GET /api/projects/admin/all` | All projects (admin) |
| `POST/PUT/DELETE /api/projects` | CRUD (admin) |
| `GET /api/sets` | List sets |
| `GET /api/sets/admin/all` | All sets (admin) |
| `GET /api/sets/:id` | Single set with products and patterns |
| `POST/PUT/DELETE /api/sets` | CRUD (admin). Accepts `product_ids[]` and `pattern_ids[]` for linking |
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
| `GET /api/pages/:key` | Single page section by section_key |
| `POST/PUT/DELETE /api/pages` | CRUD (admin). Bilingual: accepts section_title_cz/section_title_en/content_cz/content_en with fallback to legacy section_title/content |
| `PUT /api/pages/reorder-batch` | Batch reorder page sections |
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

## Admin Panel (`/admin`)

The admin panel is a single-page app in `frontend/js/admin.js` served by `frontend/admin.html`.

### Admin Sections

| Section | ID | Creates items? | Notes |
|---------|-----|---------------|-------|
| Dashboard | `dashboard` | No | Shows 6 summary cards (products, sets, projects, orders, users, subscribers) via parallel `Promise.allSettled` fetches |
| Pages | `pages` | Yes | CRUD via `/api/pages`. Bilingual via lang tabs. Fields: section_key, section_title_cz*, section_title_en, content_cz, content_en, image_url, display_order, is_active. Legacy `section_title`/`content` fields still accepted by backend for backward compat. |
| Posts | `posts` | Yes | CRUD via `/api/posts`. Bilingual via lang tabs. Fields: title_cz*, title_en, content_cz, content_en, excerpt_cz, excerpt_en, image_url, is_published |
| Menu | `menu` | Yes | CRUD via `/api/menu`. Bilingual via lang tabs. Fields: label_cz*, label_en, menu_key*, href*, icon, display_order, is_active |
| Media | `uploads` | No | Read-only gallery via `/api/uploads`. Uploads happen through public site |
| Products | `products` | Yes | CRUD via `/api/products`. Bilingual via lang tabs. Fields: title_cz*, title_en, slug, description_cz, description_en, price_czk, stock_quantity, type, category_id, sku, image_url, delivery_type, is_featured, is_active. Product Type select loaded from `/api/product-types`. Color multi-select via checkboxes with "No Color" mutual exclusion. Colors stored in `product_colors` junction table. Products are filterable by Product Type tabs. |
| Sets / Kits | `sets` | Yes | CRUD via `/api/sets`. Bilingual via lang tabs. Fields: title_cz*, title_en, slug, description_cz, description_en, what_is_inside_cz, what_is_inside_en, project_id, product_id, difficulty_level_id, estimated_time, main_image, is_featured, is_active. Note: price_czk and stock_quantity live on `set_variants` table, NOT on `crochet_sets` — not in form |
| Categories | `categories` | Yes | CRUD via `/api/categories`. Bilingual via lang tabs. Fields: title_cz*, slug*, title_en, description_cz, description_en, image_url, parent_id, display_order, is_active |
| Colors | `colors` | Yes | CRUD via `/api/colors`. Bilingual via lang tabs. Fields: name_cz*, slug*, hex_code*, name_en, display_order, is_active |
| Product Types | `product-types` | Yes | CRUD via `/api/product-types`. Bilingual via lang tabs. Fields: name_cz*, slug*, name_en, display_order, is_active. Delete blocked if type is in use by any product. |
| Patterns | `digital-patterns` | Yes | CRUD via `/api/digital-patterns`. Bilingual via lang tabs. Fields: title_cz*, title_en, project_id, delivery_mode, file_url, is_active |
| Projects | `projects` | Yes | CRUD via `/api/projects`. Bilingual via lang tabs. Fields: title_cz*, title_en, description_cz, description_en, difficulty_level_id, estimated_time, season, is_featured, display_order, main_image, is_active |
| Videos | `videos` | Yes | CRUD via `/api/videos`. Bilingual via lang tabs. Fields: title_cz*, youtube_url*, title_en, project_id, display_order, is_active |
| Orders | `orders` | No | List via `/api/orders`. Inline status dropdown (`changeOrderStatus` via `PUT /api/orders/:id/status`). View detail modal. No "Add New" button |
| Newsletter | `newsletter` | No | Read-only subscriber list via `/api/newsletter/subscribers`. No "Add New" button |
| Users | `users` | No | List via `/api/users` (admin only). Inline role dropdown (`changeUserRole` via `PUT /api/users/:id/role`). Superadmin role is non-editable. No "Add New" button |

### Bilingual System (CZ/EN Tabs)

All create/edit forms use a consistent tabbed interface for bilingual content:

- **`langTabHeader()`** — renders CZ/EN tab buttons (`<div class="lang-tabs">`)
- **`langPanel(lang, content)`** — wraps fields in a `<div class="lang-panel">` with active state
- **`initLangTabs(container)`** — attaches click handlers; tab switch hides all panels, shows selected
- **`openModal()`** — calls `initLangTabs()` after injecting form HTML
- **CZ tab is always active by default**; CZ fields have `*` required indicator in their labels
- **Data is preserved** across tab switches (hidden panels keep their `<input>` values in DOM)

#### Backend EN-optional Support

The database schema and backend routes were aligned to make EN fields truly optional:

- **DB schema** (`database.js`): All `*_en` columns use `DEFAULT ''` instead of `NOT NULL` (categories, colors, products, crochet_sets, digital_patterns, projects, posts, menu_items, page_content)
- **Products route** (`products.js`): Slug auto-generated from `title_cz` if not provided; `title_en || ''` fallback before INSERT/UPDATE
- **Categories route** (`categories.js`): Server validation only requires `title_cz` and `slug` (not `title_en`)
- **Colors route** (`colors.js`): Server validation only requires `name_cz` and `slug` (not `name_en`)
- **Menu route** (`menu.js`): Server validation only requires `menu_key`, `label_cz`, and `href` (not `label_en`)
- **Pages route** (`pages.js`): Accepts both `section_title`/`content` (legacy) and `section_title_cz`/`section_title_en`/`content_cz`/`content_en` (bilingual) with fallback for backward compat

### Admin Panel Architecture

- **Navigation**: Hash-based routing (`window.location.hash`), sections activated via `navigateToSection()`
- **Modal system**: Shared modal (`#modalOverlay`) driven by `openModal()` / `closeModal()`. Save button calls `handleModalSave()`
- **Form construction**: `buildForm(section)` in `admin.js:398` — returns HTML string for each section. Bilingual sections use `langTabHeader()` + `langPanel('cz', ...)` + `langPanel('en', ...)` pattern. Uses local `cz()`/`en()` helper aliases for brevity.
- **Form validation**: `validateForm()` in `admin.js:339` — checks only CZ required fields (e.g. title_cz, name_cz, section_title_cz, label_cz). EN fields are never required. Uses human-readable labels from a lookup map.
- **Data collection**: `collectFormData()` in `admin.js:363` — reads all `<input>` (text + checkbox), `<select>`, `<textarea>` elements by `name` attribute. Hidden language panels are still included because inputs remain in DOM. Array fields (`color_ids`, `product_ids`, `pattern_ids`) are accumulated into arrays.
- **Edit pre-population**: Only works for entities with a GET-by-ID endpoint (`/api/projects/:id`, `/api/sets/:id`, `/api/digital-patterns/:id`, `/api/videos/:id`, `/api/products/:id`). Categories, colors, menu, posts, pages lack individual GET endpoints — edit modal opens with empty form. Products and Sets: colors/products/patterns pre-populate from response.
- **"Add New" button**: Context-aware label via `getActionLabel()`. Hidden for dashboard, users, orders, newsletter. Opens modal for all other sections
- **Table rendering**: `renderRow()` switch renders type-specific columns per section. Orders and users use inline `<select>` for status/role
- **Toast notifications**: `showToast()` in `admin.js:7` — positioned fixed, auto-dismiss after 3s, three colors (success green, error red, warning amber)
- **Product Type tabs**: `renderProductTypeTabs()` in `admin.js:695` — adds sub-tab navigation to Products section, filtering by `product_type_id`. Loaded dynamically from `/api/product-types`. Always shows "All" as first tab.
- **Color selection**: `loadColorCheckboxes()` in `admin.js:623` — fetches colors from `/api/colors`, renders checkboxes with color dots. "No Color" checkbox has mutual exclusion: selecting any color unchecks No Color; selecting No Color clears all colors.
- **Color picker**: `initColorPicker()` in `admin.js:663` — dual-input color picker for the Colors section. `<input type="color">` visual picker + manual HEX text input, bidirectionally synced via `syncFromPicker()` / `syncFromHex()`. Live preview swatch (`.color-preview`) updates on any change. Invalid HEX shows error via `.form-input--error` and `.form-error` message. Validated by `isValidHex()` regex (`/^#[0-9A-Fa-f]{6}$/`). Initialized in `openModal()` when section is `'colors'`.
- **Set autocomplete**: `initSetAutocomplete()` in `admin.js:726` — creates autocomplete inputs for Products and Patterns in Set forms. Searches via `/api/products?search=` and `/api/digital-patterns?search=`. Selected items render as removable chips with hidden inputs.
- **No backend settings API existed** — Settings section (nav link + HTML) was removed entirely

### Removed from Admin

- **Settings section**: Removed from nav and HTML. No `settings` table or API route existed in the backend.
- **User creation form**: Replaced with inline role editor. No `POST /api/users` endpoint exists.

## Important Rules

1. Only modify files in `VeVaticce/` directory.
2. Do not modify `KanjoWin/` directory.
3. Backend and frontend share the same origin in dev (`localhost:3001`).
4. All API calls from frontend: `window.location.origin + '/api'`
5. Admin routes require `Bearer <token>` in `Authorization` header.
6. SQLite is used by default; set `DB_PROVIDER=postgres` for PostgreSQL.

## E-commerce Architecture

### Cart System (`frontend/js/checkout.js`)

| Function | Description |
|----------|-------------|
| `getCart()` | Reads cart from `localStorage` (key: `'cart'`) |
| `setCart(cart)` | Writes cart to `localStorage` |
| `addToCart(item)` | Adds item, deduplicates by `product_id` + `set_variant_id`, increments quantity |
| `removeFromCart(productId, variantId)` | Removes by `product_id` + `set_variant_id` combo |
| `clearCart()` | Removes all items |
| `getCartCount()` | Returns sum of all item quantities |
| `getCartTotal()` | Returns sum of `price * quantity` across all items |
| `submitOrder(orderData)` | `POST /api/orders` — creates order |

**Cart item shape:** `{ product_id?, set_variant_id?, quantity, price, title?, image_url?, product_type? }`

### Checkout Flow

1. Frontend calls `submitOrder()` → `POST /api/orders`
2. Backend creates `orders` + `order_items` records
3. Stock deducted for physical products (`product_id` or `set_variant_id`)
4. Digital items flagged for digital delivery
5. Admin manages orders via admin panel (status, payment, view)

### Storefront (`frontend/js/public.js`)

| Feature | Implementation |
|---------|---------------|
| Product listing | Dynamic via `loadFeaturedSets()`, `loadBeginnerFriendly()` from `/api/sets` and `/api/products` |
| Product cards | `renderProductCard()` — image link, title link, Buy button wired to `addToCart()` |
| Set cards | `renderSetCard()` — image link, title link, Buy button that fetches first variant price |
| Product detail | `showProductDetail(slug)` — hash-based (`#product/{slug}`), fetches via `GET /api/products?slug=`, shows image, price, colors, description, Buy button |
| Set detail | `showSetDetail(slug)` — hash-based (`#set/{slug}`), fetches via `GET /api/sets?slug=`, shows image, price from variants, description, included products/patterns, Buy button |
| Cart badge | `updateCartBadge()` — reads `getCartCount()`, updates all `.cart-badge` elements dynamically |
| Hash routing | `handleHash()` on load + `hashchange` event — routes `#product/{slug}` and `#set/{slug}` to detail views |

### Backend Slug Lookup

- `GET /api/products?slug=X` — filters by exact slug match
- `GET /api/sets?slug=X` — filters by exact slug match

## Seed Script

`backend/seed-content.js` creates comprehensive test content via the API:

```bash
node backend/seed-content.js    # requires running server
```

### Generated Content

| Entity | Count | Notes |
|--------|-------|-------|
| Products | 35 | 5 per each of 7 product types (yarn, hooks, needles, tools, accessories, patterns, other) |
| Post Categories | 5 | Návody, Tipy a triky, Novinky, Inspirace, Vzory |
| Projects | 10 | With difficulty levels, estimated times, CZ/EN |
| Digital Patterns | 10 | Linked to projects, delivery_mode: 'download' |
| Sets/Kits | 7 | Each with 3 products + 1 pattern linked |
| Set Variants | 10-12 | Basic/Premium variants per set with prices and stock |
| Blog Posts | 10 | CZ/EN content, HTML body, published |
| Videos | 10 | YouTube URLs, linked to projects |

### Slug Generation

Both the seed script and backend routes handle Czech diacritics:

- **seed-content.js**: `slugify()` function maps Czech accented chars (á→a, č→c, etc.) before applying regex
- **Backend `generateSlug()`** (in `sets.js`, `projects.js`, `posts.js`, `digital_patterns.js`, `products.js`): Same diacritics normalization applied when auto-generating slugs from titles

### Important Notes

- Run against a fresh DB (delete `backend/vevaticce.db`) or existing data will cause slug collisions → products fall back to timestamp-based slugs
- Seed script takes ~30-60 seconds for all ~87 API calls
- Each set links 3 products (via `product_ids[]`) and 1 pattern (via `pattern_ids[]`)
- Uses superadmin credentials (`superadmin@vevaticce.cz` / `Vevaticce2026!`)
- Image URLs from Unsplash (crochet/knitting related), YouTube video IDs are real but for testing