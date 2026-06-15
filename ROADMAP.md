# Ve Vatičce – Development Roadmap

> **Goal:** Build a unified bilingual (CZ/EN) e-commerce and content platform for the crochet brand **Ve Vatičce**, reusing the KanjoWin architecture where possible and adapting all car-competition logic into a project/kit/product-centric model.

---

## Phase 1: Foundation (Core Reuse & Adaptation)

| # | Task | Status | Notes |
|---|------|--------|-------|
| 1 | **Initialize project** (`package.json`, `.env.example`, folder structure) | ✅ Done | Copied from KanjoWin |
| 2 | **Adapt `database.js`** – remove car tables, add Ve Vatičce schema (projects, sets, variants, colors, patterns, etc.) | ⬜ | High priority |
| 3 | **Adapt `server.js`** – rename, update routes, remove car logic | ⬜ | High priority |
| 4 | **Auth system** – reuse KanjoWin auth (JWT, bcrypt, roles: user/admin/dev/superadmin) | ⬜ | Reuse as-is |
| 5 | **Admin layout** – adapt `admin.html` sidebar: Dashboard, Pages, Projects, Sets, Products, Categories, Colors, Patterns, Videos, Posts, Media, Orders, Users, Newsletter, Menu, Settings | ⬜ | Adapt HTML & CSS |
| 6 | **Media / Uploads** – reuse Multer + uploads route as-is | ⬜ | Reuse as-is |
| 7 | **Bilingual foundation** – ensure all public & admin content supports CZ/EN | ⬜ | Reuse translation logic |

---

## Phase 2: Data Layer & Core Entities

| # | Task | Notes |
|---|------|-------|
| 8 | **Users** – reuse KanjoWin users table (remove `kanjo_points_balance`) | Adapt schema |
| 9 | **Categories** – hierarchical, bilingual, image, order, active | New table + route |
| 10 | **Colors** – name CZ/EN, slug, hex, order, active | New table + route |
| 11 | **Difficulty Levels** – name CZ/EN, slug, order | New table + route |
| 12 | **Tags** – name CZ/EN, slug | New table + route |
| 13 | **Projects** – core entity: title, slug, description, image, gallery, difficulty, time, type, season, active, featured, order | New table + route |
| 14 | **Sets / Kits** – linked to project, title, description, inside contents, price, image, active, featured | New table + route |
| 15 | **Set Variants** – linked to set + color, SKU, price, stock, image, active | New table + route |
| 16 | **Digital Patterns** – linked to project, title, description, file, delivery mode, difficulty, active | New table + route |
| 17 | **Products** – generic shop products, types: set, yarn, cord, tool, stuffing, eye, nose, marker, counter, accessory, gift_card, other | Adapt KanjoWin products |
| 18 | **Posts / Blog** – reuse KanjoWin posts, add related project/set fields | Adapt schema |
| 19 | **CMS Pages** – reuse KanjoWin page_content | Reuse as-is |
| 20 | **Videos** – reuse KanjoWin videos, add project_id | Adapt schema |
| 21 | **Menu** – reuse KanjoWin menu_items, update default items for Ve Vatičce | Adapt defaults |
| 22 | **Newsletter** – reuse KanjoWin newsletter table + double opt-in | Reuse as-is |
| 23 | **Delivery Methods** – reuse KanjoWin delivery_methods | Reuse as-is |
| 24 | **Orders** – adapt KanjoWin orders: support physical + digital, mixed cart, guest checkout, digital delivery status | Adapt schema |
| 25 | **Order Items** – normalize: split orders table into orders + order_items (to support multiple items per order) | Schema refactor |
| 26 | **Settings** – admin config, shop settings, payment placeholders | New/Adapt |

---

## Phase 3: Backend API Routes

| # | Route | Description |
|---|-------|-------------|
| 27 | `auth.js` – reuse KanjoWin auth (login, register, profile, password change, roles) | Reuse + adapt |
| 28 | `users.js` – list, search, update role, delete (except superadmin) | Reuse as-is |
| 29 | `categories.js` – CRUD, hierarchical, active filter | New |
| 30 | `colors.js` – CRUD, order, active filter | New |
| 31 | `difficulty_levels.js` – CRUD, order | New |
| 32 | `tags.js` – CRUD | New |
| 33 | `projects.js` – CRUD, filter by difficulty/season/type/featured, related data | New |
| 34 | `sets.js` – CRUD, linked to project, variant mgmt | New |
| 35 | `set_variants.js` – CRUD per set | New (or nested in sets) |
| 36 | `digital_patterns.js` – CRUD, linked to project | New |
| 37 | `products.js` – full CRUD with type/category/related fields | Adapt KanjoWin |
| 38 | `posts.js` – full CRUD with bilingual + related fields | Adapt KanjoWin |
| 39 | `pages.js` – reuse KanjoWin | Reuse as-is |
| 40 | `menu.js` – reuse KanjoWin | Reuse as-is |
| 41 | `videos.js` – CRUD, linked to project | Adapt KanjoWin |
| 42 | `orders.js` – create, list admin, update status, view detail, digital delivery | Adapt KanjoWin |
| 43 | `checkout.js` – guest/registered, mixed cart, digital/physical split, payment | New/Adapt |
| 44 | `uploads.js` – reuse Multer media library | Reuse as-is |
| 45 | `newsletter.js` – subscribe, confirm, unsubscribe, list | Reuse as-is |
| 46 | `settings.js` – get/set shop config, admins, delivery, payment, language | New/Adapt |
| 47 | `translations.js` – optional: if using dynamic translations table | Reuse as-is |

---

## Phase 4: Admin Panel Frontend

| # | Section | Key Features |
|---|---------|-------------|
| 48 | **Dashboard** – stats overview (orders, users, products, newsletter) | New/Adapt |
| 49 | **Pages** – reuse KanjoWin pages admin | Reuse |
| 50 | **Posts** – bilingual tabs, featured image, tags, related projects/sets | Adapt |
| 51 | **Media** – drag & drop upload, browse, delete | Reuse |
| 52 | **Projects** – CZ/EN tabs, image picker, gallery, difficulty, time, tags, related sets/patterns/products/videos, active/featured/order | New |
| 53 | **Sets / Kits** – linked to project, CZ/EN, price, stock, image, variant mgmt modal | New |
| 54 | **Products** – type selector, category, CZ/EN, price, stock, SKU, image, gallery, delivery type, related fields, active/featured | Adapt |
| 55 | **Categories** – tree view, parent selector, CZ/EN, image, order, active | New |
| 56 | **Colors** – name CZ/EN, slug, hex picker, order, active | New |
| 57 | **Digital Patterns** – linked to project, CZ/EN, PDF upload, delivery mode, difficulty, active | New |
| 58 | **Videos** – linked to project, CZ/EN, YouTube URL, order, active | Adapt |
| 59 | **Orders** – list, search, filter by status/payment/delivery, detail view, update status, mark digital sent | Adapt |
| 60 | **Users** – list, search, edit role, delete (except superadmin) | Reuse |
| 61 | **Newsletter** – list subscribers, export, status filter | Reuse |
| 62 | **Menu** – reorder links, CZ/EN labels, visibility | Reuse |
| 63 | **Settings** – admins, delivery methods, payment config, shop config, language | Adapt |

---

## Phase 5: Public Frontend

| # | Page / Section | Features |
|---|----------------|----------|
| 64 | **Public layout** – warm creative brand feel, warm colors, typography | New CSS |
| 65 | **Header / Nav** – bilingual switcher, menu from DB, cart icon, user icon | Adapt |
| 66 | **Homepage** – hero, featured sets, project types, beginner section, color chooser, learning, mindfulness, blog, newsletter | New |
| 67 | **Shop index** – sets, patterns, yarn, tools, etc. | New |
| 68 | **Sets listing** – grid, filters (project type, color, difficulty, time, price, season, style, stock, bestseller, new) | New |
| 69 | **Set detail** – title, project, gallery, color selector, price, stock, difficulty, time, contents, add to cart, related | New |
| 70 | **Digital Patterns listing** – filters (type, difficulty, format, free/paid, related set, material, time) | New |
| 71 | **Digital Pattern detail** – title, project, format, difficulty, time, materials, tools, related set, add to cart | New |
| 72 | **Project detail** – title, image, gallery, difficulty, time, description, sets, colors, pattern, materials, tools, videos, blog, similar | New |
| 73 | **Projects by type** – bags, hats, socks, plushies, decorations, home decor | New |
| 74 | **Product listing (yarn, tools, etc.)** – filters per type | New |
| 75 | **Product detail** – generic product page | Adapt |
| 76 | **Cart** – mini cart, full cart, quantity mgmt | Adapt |
| 77 | **Checkout** – guest + registered, address, delivery method, payment, mixed digital/physical | New/Adapt |
| 78 | **Payment success** – confirmation, digital download links | New/Adapt |
| 79 | **User dashboard** – profile, orders, digital downloads | New/Adapt |
| 80 | **Login / Register** – reuse KanjoWin forms | Reuse |
| 81 | **Blog / Posts** – listing, detail, related products/sets | Adapt |
| 82 | **CMS Pages** – About, How to Shop, Contact, etc. | Reuse |
| 83 | **Learn / Mindfulness** – static-ish pages with CMS content | New |
| 84 | **Newsletter signup** – footer widget, dedicated page | Reuse |
| 85 | **Color chooser page** – visual color filter → set listing | New |

---

## Phase 6: Advanced Features

| # | Feature | Description |
|---|---------|-------------|
| 86 | **Search** – full-text across projects, sets, products, posts | Future |
| 87 | **Related products engine** – “ Similar projects / sets / products” | Phase 3 basic |
| 88 | **Bestseller / New badges** – admin toggle + auto logic | Phase 3 basic |
| 89 | **SEO** – meta tags, slugs, sitemap, structured data | Phase 3 |
| 90 | **Analytics** – optional basic order/sales stats | Future |

---

## KanjoWin → Ve Vatičce Feature Mapping

| KanjoWin Feature | Ve Vatičce Counterpart | Action |
|------------------|------------------------|--------|
| Users / Auth | Users / Auth (same, remove kanjo_points) | Reuse |
| Products | Products (add type, category, related fields) | Adapt |
| Current Round | Projects / Sets | Remove / Replace |
| Bets | — | Remove |
| Car Winners | — | Remove |
| Posts | Posts (add related project/set fields) | Adapt |
| Pages | Pages (reuse as-is) | Reuse |
| Menu | Menu (update default items) | Adapt |
| Orders | Orders (add digital delivery, normalize items) | Adapt |
| Cart | Cart | Reuse |
| Payments (GoPay) | Payments (placeholder for now) | Adapt |
| Videos | Videos (add project_id) | Adapt |
| Newsletter | Newsletter | Reuse |
| Media / Uploads | Media / Uploads | Reuse |
| Translations | Translations | Reuse |
| Settings | Settings (add crochet-specific config) | Adapt |
| Delivery Methods | Delivery Methods | Reuse |
| Gallery | Gallery (reuse for media library) | Reuse |

---

## Tech Stack

| Layer | Technology | Source |
|-------|-----------|--------|
| Backend Runtime | Node.js + Express (ES Modules) | KanjoWin |
| Database | SQLite (dev) / PostgreSQL (prod) | KanjoWin |
| Auth | JWT (24h) + bcrypt (async) | KanjoWin |
| Frontend | Vanilla JS (class-based, Manager pattern) | KanjoWin |
| Styling | Custom CSS | Adapt brand |
| Icons | Font Awesome | KanjoWin |
| File Uploads | Multer | KanjoWin |
| Email | Nodemailer | KanjoWin |
| Tests | Jest + ESM + supertest | KanjoWin |

---

## Next Immediate Steps (Phase 1 Focus)

1. ✅ Copy `package.json`, `.env.example`
2. Create `backend/` and `frontend/` folders
3. Adapt `database.js` – rename db file, drop car tables, add all Ve Vatičce tables
4. Adapt `server.js` – rename, remove car routes, add all new routes
5. Copy/adapt auth, users, uploads, pages, menu, posts, newsletter, delivery, settings
6. Build new routes: categories, colors, difficulty, tags, projects, sets, variants, patterns, products, orders, checkout
7. Adapt `admin.html` sidebar for Ve Vatičce
8. Build minimal admin JS managers for each section
9. Build minimal public `index.html` + CSS
10. Run `npm install`, `npm start`, test basic health + admin login

---

## Notes

- **Data rules:** Only modify files inside the `VeVaticce/` folder.
- **Inspiration:** All KanjoWin code lives in `KanjoWin/` and should be copied/adapted, never modified.
- **Branding:** Warm, creative, soft color palette suitable for a handmade/crochet brand.
- **Central question:** *“What do I want to crochet?”* — the entire UI should guide the user toward answering this.
