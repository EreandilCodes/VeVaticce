/**
 * Seed test content via the API.
 * Run: node backend/seed-content.js
 * Requires the app to be running on localhost:3001
 */

const API = 'http://localhost:3001/api';

async function fetchJson(url, opts = {}) {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json', ...opts.headers },
    ...opts
  });
  const data = await res.json();
  if (!res.ok) throw new Error(JSON.stringify(data));
  return data;
}

async function login() {
  const data = await fetchJson(`${API}/auth/login`, {
    method: 'POST',
    body: JSON.stringify({ email: 'superadmin@vevaticce.cz', password: 'Vevaticce2026!' })
  });
  return data.token;
}

function headers(token) {
  return { headers: { Authorization: `Bearer ${token}` } };
}

function auth(token) {
  return { Authorization: `Bearer ${token}` };
}

// ── Slugify with Czech diacritics support ──
function slugify(text) {
  const map = {
    'á': 'a', 'ä': 'a', 'č': 'c', 'ď': 'd', 'é': 'e', 'ě': 'e', 'ë': 'e',
    'í': 'i', 'ï': 'i', 'ň': 'n', 'ó': 'o', 'ö': 'o', 'ř': 'r', 'š': 's',
    'ť': 't', 'ú': 'u', 'ů': 'u', 'ü': 'u', 'ý': 'y', 'ž': 'z',
    'Á': 'A', 'Ä': 'A', 'Č': 'C', 'Ď': 'D', 'É': 'E', 'Ě': 'E', 'Ë': 'E',
    'Í': 'I', 'Ï': 'I', 'Ň': 'N', 'Ó': 'O', 'Ö': 'O', 'Ř': 'R', 'Š': 'S',
    'Ť': 'T', 'Ú': 'U', 'Ů': 'U', 'Ü': 'U', 'Ý': 'Y', 'Ž': 'Z'
  };
  return text
    .replace(/[áäčďéěëíïňóöřšťúůüýžÁÄČĎÉĚËÍÏŇÓÖŘŠŤÚŮÜÝŽ]/g, c => map[c] || c)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

// ── Image URLs (all from Unsplash crochet/knitting related, reliable) ──
const IMG = {
  yarn1: 'https://images.unsplash.com/photo-1582045218611-0accd1e0e3c7?w=400',
  yarn2: 'https://images.unsplash.com/photo-1542219557-9b2e5c2b0fb0?w=400',
  yarn3: 'https://images.unsplash.com/photo-1607346256332-94d2edba6f1a?w=400',
  yarn4: 'https://images.unsplash.com/photo-1596895530675-f5e1b27e89cf?w=400',
  yarn5: 'https://images.unsplash.com/photo-1576417081772-3c3a5ab4a532?w=400',
  hook1: 'https://images.unsplash.com/photo-1589894404891-d48f8b5c1e5c?w=400',
  hook2: 'https://images.unsplash.com/photo-1562007908-17c67e878c8a?w=400',
  needle1: 'https://images.unsplash.com/photo-1622979135225-d2ba269cf1ac?w=400',
  needle2: 'https://images.unsplash.com/photo-1628359355624-8558941f9fb0?w=400',
  tool1: 'https://images.unsplash.com/photo-1595341888016-a392ef81b7de?w=400',
  tool2: 'https://images.unsplash.com/photo-1590650516494-0c8e4a4dd67e?w=400',
  acc1: 'https://images.unsplash.com/photo-1584043720430-8a1a2dd1f07c?w=400',
  acc2: 'https://images.unsplash.com/photo-1567113463300-102a7eb3cb26?w=400',
  set1: 'https://images.unsplash.com/photo-1603569639068-348c32311b13?w=600',
  set2: 'https://images.unsplash.com/photo-1543073270-d78a0f69498e?w=600',
  set3: 'https://images.unsplash.com/photo-1513695642422-24e383d50760?w=600',
  set4: 'https://images.unsplash.com/photo-1589317334278-8c595af810e4?w=600',
  set5: 'https://images.unsplash.com/photo-1556905055-8f3589eb0e9e?w=600',
  blog1: 'https://images.unsplash.com/photo-1556905055-8f3589eb0e9e?w=800',
  blog2: 'https://images.unsplash.com/photo-1516975080664-7f0f5bda9c1d?w=800',
  blog3: 'https://images.unsplash.com/photo-1520013817300-d4d3a7dcd62f?w=800',
  blog4: 'https://images.unsplash.com/photo-1578301978693-85fa9c0320b9?w=800',
  blog5: 'https://images.unsplash.com/photo-1485230905346-71ccb9516695?w=800',
  blog6: 'https://images.unsplash.com/photo-1603569639068-348c32311b13?w=800',
  blog7: 'https://images.unsplash.com/photo-1513519245088-0e1292e5ae27?w=800',
  videoThumb: 'https://img.youtube.com/vi/',
  pattern1: 'https://images.unsplash.com/photo-1601632202910-5b7bfbfba13f?w=400',
  pattern2: 'https://images.unsplash.com/photo-1601632202910-5b7bfbfba13f?w=400',
};

// YouTube video IDs for testing
const YT_IDS = [
  'GzOwLS0ic4k', 'Rz1ul7CAx0k', '7E0f9K7Fkjo', 'dQw4w9WgXcQ',
  'jNQXAC9IVRw', 'kJQP7kiw5Fk', '9bZkp7q19f0', 'fJ9rUzIMcZQ',
  '_6-MP2i5CgM', 'Tg4Mg7L8xq8'
];

const seed = {
  products: [], patterns: [], posts: [], videos: [],
  projects: [], sets: [], variants: [], categories: []
};

async function createProductTypeProducts(token, typeId, typeSlug, typeName, count = 5) {
  const colors = [1, 3, 5, 7, 9, 11, 13, 15, 17, 19]; // pool of color IDs
  const images = {
    yarn: [IMG.yarn1, IMG.yarn2, IMG.yarn3, IMG.yarn4, IMG.yarn5],
    hooks: [IMG.hook1, IMG.hook2, IMG.hook1, IMG.hook2, IMG.hook1],
    needles: [IMG.needle1, IMG.needle2, IMG.needle1, IMG.needle2, IMG.needle1],
    tools: [IMG.tool1, IMG.tool2, IMG.tool1, IMG.tool2, IMG.tool1],
    accessories: [IMG.acc1, IMG.acc2, IMG.acc1, IMG.acc2, IMG.acc1],
    patterns: [IMG.pattern1, IMG.pattern2, IMG.pattern1, IMG.pattern2, IMG.pattern1],
    other: [IMG.yarn1, IMG.hook1, IMG.needle1, IMG.tool1, IMG.acc1],
  };
  const typeImages = images[typeSlug] || images.other;
  const prices = [129, 249, 399, 549, 790, 1290, 1890, 2590, 3490, 4990];

  const productNames = {
    yarn: [
      { cz: 'Merino vlna Přírodní', en: 'Natural Merino Wool' },
      { cz: 'Bavlněná příze Růžová', en: 'Cotton Yarn Pink' },
      { cz: 'Alpaka směs Šedá', en: 'Alpaca Blend Grey' },
      { cz: 'Lněná příze Lněná', en: 'Linen Yarn Flax' },
      { cz: 'Hedvábná příze Duha', en: 'Silk Yarn Rainbow' },
    ],
    hooks: [
      { cz: 'Háček 3,0 mm Bambus', en: 'Crochet Hook 3.0mm Bamboo' },
      { cz: 'Háček 4,5 mm Hliník', en: 'Crochet Hook 4.5mm Aluminium' },
      { cz: 'Sada háčků 6 ks', en: 'Crochet Hook Set 6 pcs' },
      { cz: 'Háček Tunis 5,0 mm', en: 'Tunisian Hook 5.0mm' },
      { cz: 'Háček 2,0 mm Ocel', en: 'Steel Hook 2.0mm' },
    ],
    needles: [
      { cz: 'Jehlice 4,0 mm Bambus', en: 'Knitting Needles 4.0mm Bamboo' },
      { cz: 'Jehlice 5,5 mm Kov', en: 'Knitting Needles 5.5mm Metal' },
      { cz: 'Kruhové jehlice 80 cm', en: 'Circular Needles 80cm' },
      { cz: 'Sada ponožkových jehlic', en: 'Sock Needle Set' },
      { cz: 'Pomocná jehlice Copánková', en: 'Cable Needle' },
    ],
    tools: [
      { cz: 'Nůžky na přízi Kreativ', en: 'Yarn Scissors Creative' },
      { cz: 'Měřidlo na háčky', en: 'Hook Gauge' },
      { cz: 'Počítadlo řad Digitální', en: 'Digital Row Counter' },
      { cz: 'Jehlice na zapošívání', en: 'Tapestry Needles Set' },
      { cz: 'Blokovací desky 30x30', en: 'Blocking Boards 30x30' },
    ],
    accessories: [
      { cz: 'Krabice na přízi Velká', en: 'Large Yarn Box' },
      { cz: 'Organizér na háčky', en: 'Crochet Hook Organizer' },
      { cz: 'Značkovače ok 50 ks', en: 'Stitch Markers 50 pcs' },
      { cz: 'Taška na háčkování', en: 'Crochet Project Bag' },
      { cz: 'Klíčenka s bambulí', en: 'Pom-pom Keychain DIY Kit' },
    ],
    patterns: [
      { cz: 'Vzor Klasický copánek', en: 'Classic Cable Pattern' },
      { cz: 'Vzor Perličkový', en: 'Seed Stitch Pattern' },
      { cz: 'Vzor Síťovaný', en: 'Mesh Pattern' },
      { cz: 'Vzor Vlnkový', en: 'Wave Pattern' },
      { cz: 'Vzor Kopretinový', en: 'Daisy Pattern' },
    ],
    other: [
      { cz: 'Dárková krabice Prázdná', en: 'Gift Box Empty' },
      { cz: 'Samolepky Ve Vatičce', en: 'Ve Vatičce Stickers' },
      { cz: 'Přívěsek Háček Zlatý', en: 'Gold Hook Charm' },
      { cz: 'Kartička s návodem', en: 'Pattern Card Blank' },
      { cz: 'Pytlík na projekt Lněný', en: 'Linen Project Pouch' },
    ],
  };

  const names = productNames[typeSlug] || productNames.other;
  const results = [];

  for (let i = 0; i < count; i++) {
    const n = names[i] || { cz: `${typeName} Produkt ${i + 1}`, en: `${typeName} Product ${i + 1}` };
    const slug = `${typeSlug}-${slugify(n.cz)}`;
    const assignColors = i === 0 ? [] : i === 1 ? [colors[0]] : [colors[i % colors.length], colors[(i + 2) % colors.length]];
    const body = {
      product_type_id: typeId,
      title_cz: n.cz,
      title_en: n.en,
      slug,
      description_cz: `Popis produktu ${n.cz}. Tento výrobek je součástí nabídky Ve Vatičce.`,
      description_en: `Product description for ${n.en}. This item is part of the Ve Vatičce collection.`,
      price_czk: prices[i % prices.length],
      stock_quantity: Math.floor(Math.random() * 50) + 5,
      image_url: typeImages[i % typeImages.length],
      delivery_type: 'physical',
      is_active: 1,
      is_featured: i < 2 ? 1 : 0,
      color_ids: assignColors,
    };
    try {
      const result = await fetchJson(`${API}/products`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(body),
      });
      results.push(result.product || result);
      console.log(`  ✓ Product: ${n.cz} (${typeSlug})`);
    } catch (err) {
      // try without slug if duplicate
      delete body.slug;
      body.slug = `${typeSlug}-product-${Date.now()}-${i}`;
      try {
        const result = await fetchJson(`${API}/products`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify(body),
        });
        results.push(result.product || result);
        console.log(`  ✓ Product: ${n.cz} (${typeSlug}) [alt slug]`);
      } catch (err2) {
        console.error(`  ✗ Product: ${n.cz} failed: ${err2.message}`);
      }
    }
  }
  return results;
}

async function main() {
  console.log('\n=== Ve Vatičce Seed Script ===\n');
  const token = await login();
  console.log('✓ Logged in as superadmin\n');

  // ── 1. Product Types (read existing) ──
  const types = await fetchJson(`${API}/product-types`, headers(token));
  console.log(`Found ${types.length} product types:\n  ${types.map(t => `${t.id}:${t.slug}`).join(', ')}\n`);

  // ── 2. Products (5+ per type) ──
  console.log('--- Creating Products ---');
  for (const type of types) {
    if (!type.is_active) continue;
    console.log(`\n[${type.name_cz} (${type.slug})]`);
    const prods = await createProductTypeProducts(token, type.id, type.slug, type.name_cz, 5);
    seed.products.push(...prods);
  }
  console.log(`\n✓ ${seed.products.length} products created total\n`);

  // ── 3. Categories (for articles/posts) ──
  console.log('--- Creating Post Categories ---');
  const cats = [
    { cz: 'Návody', en: 'Tutorials' },
    { cz: 'Tipy a triky', en: 'Tips & Tricks' },
    { cz: 'Novinky', en: 'News' },
    { cz: 'Inspirace', en: 'Inspiration' },
    { cz: 'Vzory', en: 'Patterns' },
  ];
  for (const cat of cats) {
    try {
      const result = await fetchJson(`${API}/categories`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          title_cz: cat.cz,
          slug: slugify(cat.cz),
          title_en: cat.en,
          is_active: 1,
        }),
      });
      seed.categories.push(result);
      console.log(`  ✓ Category: ${cat.cz}`);
    } catch (err) {
      console.log(`  - Category: ${cat.cz} (${err.message})`);
    }
  }

  // ── 4. Projects ──
  console.log('\n--- Creating Projects ---');
  const projectData = [
    { cz: 'Síťová kabelka', en: 'Mesh Bag', diff: 1, time: '4 hodiny' },
    { cz: 'Medvídek Bruno', en: 'Bruno Bear', diff: 3, time: '8 hodin' },
    { cz: 'Bavlněný klobouk', en: 'Cotton Hat', diff: 2, time: '3 hodiny' },
    { cz: 'Ponožky Comfort', en: 'Comfort Socks', diff: 3, time: '6 hodin' },
    { cz: 'Dekýnka Babiččiny čtverce', en: 'Granny Square Blanket', diff: 2, time: '20 hodin' },
    { cz: 'Košík Boho', en: 'Boho Basket', diff: 1, time: '2 hodiny' },
    { cz: 'Šála Nekonečná', en: 'Infinity Scarf', diff: 1, time: '3 hodiny' },
    { cz: 'Amička Králíček', en: 'Amigurumi Bunny', diff: 3, time: '5 hodin' },
    { cz: 'Záclonka Vintage', en: 'Vintage Curtain', diff: 4, time: '15 hodin' },
    { cz: 'Čepice s bambulí', en: 'Pom-pom Hat', diff: 2, time: '2 hodiny' },
  ];
  for (const p of projectData) {
    try {
      const result = await fetchJson(`${API}/projects`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          title_cz: p.cz,
          title_en: p.en,
          description_cz: `Projekt ${p.cz}. Podrobný návod s videem.`,
          description_en: `${p.en} project. Detailed tutorial with video.`,
          difficulty_level_id: p.diff,
          estimated_time: p.time,
          main_image: IMG[`blog${projectData.indexOf(p) % 7 + 1}`] || IMG.blog1,
          is_active: 1,
          is_featured: projectData.indexOf(p) < 3 ? 1 : 0,
        }),
      });
      seed.projects.push(result.project || result);
      console.log(`  ✓ Project: ${p.cz}`);
    } catch (err) {
      console.error(`  ✗ Project: ${p.cz} failed: ${err.message}`);
    }
  }

  // ── 5. Digital Patterns ──
  console.log('\n--- Creating Patterns ---');
  const patternData = [
    { cz: 'Síťová kabelka PDF', en: 'Mesh Bag PDF', proj: 0 },
    { cz: 'Medvídek Bruno PDF', en: 'Bruno Bear PDF', proj: 1 },
    { cz: 'Bavlněný klobouk PDF', en: 'Cotton Hat PDF', proj: 2 },
    { cz: 'Ponožky Comfort PDF', en: 'Comfort Socks PDF', proj: 3 },
    { cz: 'Dekýnka Babiččiny čtverce PDF', en: 'Granny Square Blanket PDF', proj: 4 },
    { cz: 'Košík Boho PDF', en: 'Boho Basket PDF', proj: 5 },
    { cz: 'Šála Nekonečná PDF', en: 'Infinity Scarf PDF', proj: 6 },
    { cz: 'Amička Králíček PDF', en: 'Amigurumi Bunny PDF', proj: 7 },
    { cz: 'Záclonka Vintage PDF', en: 'Vintage Curtain PDF', proj: 8 },
    { cz: 'Čepice s bambulí PDF', en: 'Pom-pom Hat PDF', proj: 9 },
  ];
  for (const p of patternData) {
    try {
      const result = await fetchJson(`${API}/digital-patterns`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          title_cz: p.cz,
          title_en: p.en,
          project_id: seed.projects[p.proj]?.id || null,
          delivery_mode: 'download',
          file_url: `https://example.com/patterns/${p.cz.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.pdf`,
          is_active: 1,
        }),
      });
      seed.patterns.push(result.pattern || result);
      console.log(`  ✓ Pattern: ${p.cz}`);
    } catch (err) {
      console.error(`  ✗ Pattern: ${p.cz} failed: ${err.message}`);
    }
  }

  // ── 6. Sets/Kits ──
  console.log('\n--- Creating Sets / Kits ---');
  const setData = [
    { cz: 'Startovací sada pro začátečníky', en: "Beginner's Starter Kit", desc: 'Vše potřebné pro první háčkovaný projekt. Obsahuje přízi, háček a jednoduchý návod.', diff: 1, time: '2 hodiny', proj: 0, featured: 1 },
    { cz: 'Sada Síťová kabelka', en: 'Mesh Bag Kit', desc: 'Kompletní sada pro uháčkování síťové kabelky. Kvalitní bavlněná příze a háček v ceně.', diff: 2, time: '4 hodiny', proj: 0, featured: 1 },
    { cz: 'Sada Medvídek Bruno', en: 'Bruno Bear Kit', desc: 'Vše pro výrobu roztomilého medvídka. Příze, výplň, bezpečnostní oči a háček.', diff: 3, time: '8 hodin', proj: 1, featured: 1 },
    { cz: 'Sada Ponožky Comfort', en: 'Comfort Socks Kit', desc: 'Ponožkový set: kvalitní ponožková příze, sada jehlic a návod krok za krokem.', diff: 3, time: '6 hodin', proj: 3, featured: 0 },
    { cz: 'Dárková sada Premium', en: 'Premium Gift Set', desc: 'Luxusní dárková sada s výběrem přízí, exkluzivním vzorem a ručně vyráběnými doplňky.', diff: 2, time: '10 hodin', proj: 4, featured: 1 },
    { cz: 'Sada Košík Boho', en: 'Boho Basket Kit', desc: 'Rychlý a snadný projekt pro začátečníky. Silná příze a háček v sadě.', diff: 1, time: '2 hodiny', proj: 5, featured: 0 },
    { cz: 'Sada Amigurumi Králíček', en: 'Amigurumi Bunny Kit', desc: 'Roztomilý králíček k uháčkování. Vše včetně bezpečnostních očí a výplně.', diff: 3, time: '5 hodin', proj: 7, featured: 0 },
  ];
  for (const s of setData) {
    const slug = slugify(s.cz);
    try {
      const body = {
        title_cz: s.cz,
        title_en: s.en,
        slug,
        description_cz: s.desc,
        description_en: s.desc,
        difficulty_level_id: s.diff,
        estimated_time: s.time,
        project_id: seed.projects[s.proj]?.id || null,
        main_image: IMG[`set${(setData.indexOf(s) % 5) + 1}`] || IMG.set1,
        is_active: 1,
        is_featured: s.featured,
        // Link first 3 products of different types
        product_ids: seed.products.slice(setData.indexOf(s) * 3 % seed.products.length, setData.indexOf(s) * 3 % seed.products.length + Math.min(3, seed.products.length)).map(p => p.id),
        // Link first pattern that matches the project
        pattern_ids: seed.patterns.filter(p => p.project_id === (seed.projects[s.proj]?.id || null)).map(p => p.id),
      };
      const result = await fetchJson(`${API}/sets`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(body),
      });
      seed.sets.push(result.set || result);
      console.log(`  ✓ Set: ${s.cz}`);
    } catch (err) {
      console.error(`  ✗ Set: ${s.cz} failed: ${err.message}`);
    }
  }

  // ── 7. Set Variants (prices + stock for each set) ──
  console.log('\n--- Creating Set Variants ---');
  for (const set of seed.sets) {
    const setId = set.id;
    const variantCount = Math.floor(Math.random() * 2) + 1;
    for (let v = 0; v < variantCount; v++) {
      try {
        const result = await fetchJson(`${API}/variants`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({
            set_id: setId,
            variant_name_cz: v === 0 ? 'Základní' : 'Premium',
            variant_name_en: v === 0 ? 'Basic' : 'Premium',
            price_czk: 399 + v * 300,
            stock_quantity: 10 + v * 5,
            sku: `SET-${setId}-${v}`,
            is_active: 1,
          }),
        });
        seed.variants.push(result.variant || result);
      } catch (err) {
        // variant may already exist
      }
    }
  }
  console.log(`  ✓ ${seed.variants.length} variants created`);

  // ── 8. Posts (Articles) ──
  console.log('\n--- Creating Posts ---');
  const postData = [
    { cz: 'Jak začít s háčkováním – průvodce pro úplné začátečníky', en: 'How to Start Crocheting – A Complete Beginner\'s Guide', cat: 'Návody', img: IMG.blog1 },
    { cz: '5 nejčastějších chyb při háčkování a jak se jim vyhnout', en: '5 Most Common Crochet Mistakes and How to Avoid Them', cat: 'Tipy a triky', img: IMG.blog2 },
    { cz: 'Představujeme nové podzimní barvy přízí 2025', en: 'Introducing Our New Autumn Yarn Colors 2025', cat: 'Novinky', img: IMG.blog3 },
    { cz: 'Tipy na výběr správné příze pro váš projekt', en: 'Tips for Choosing the Right Yarn for Your Project', cat: 'Návody', img: IMG.blog4 },
    { cz: '10 inspirací na háčkované dárky', en: '10 Crochet Gift Ideas', cat: 'Inspirace', img: IMG.blog5 },
    { cz: 'Návod: Síťová kabelka krok za krokem', en: 'Tutorial: Mesh Bag Step by Step', cat: 'Návody', img: IMG.blog6 },
    { cz: 'Háčkování jako terapie – jak nás tvoření uklidňuje', en: 'Crochet as Therapy – How Creating Calms Us', cat: 'Inspirace', img: IMG.blog7 },
    { cz: 'Rozhovor s návrhářkou: Inspirace z celého světa', en: 'Interview with a Designer: Inspiration from Around the World', cat: 'Inspirace', img: IMG.blog1 },
    { cz: 'Nové digitální vzory ke stažení', en: 'New Digital Patterns Available for Download', cat: 'Vzory', img: IMG.blog2 },
    { cz: 'Háčkovaná zoo – 5 zvířátek pro děti', en: 'Crochet Zoo – 5 Animal Toys for Kids', cat: 'Vzory', img: IMG.blog3 },
  ];
  for (const p of postData) {
    try {
      const catMatch = seed.categories.find(c => c.title_cz === p.cat);
      const result = await fetchJson(`${API}/posts`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          title_cz: p.cz,
          title_en: p.en,
          excerpt_cz: `Stručný úvod k článku "${p.cz}".`,
          excerpt_en: `Brief introduction to "${p.en}".`,
          content_cz: `<h2>${p.cz}</h2><p>Toto je plný obsah článku. Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.</p><p>Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.</p><p>Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur.</p>`,
          content_en: `<h2>${p.en}</h2><p>This is the full article content. Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.</p><p>Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.</p><p>Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur.</p>`,
          image_url: p.img,
          is_published: 1,
        }),
      });
      seed.posts.push(result);
      console.log(`  ✓ Post: ${p.cz.slice(0, 50)}...`);
    } catch (err) {
      console.error(`  ✗ Post: ${p.cz.slice(0, 30)} failed: ${err.message}`);
    }
  }

  // ── 9. Videos ──
  console.log('\n--- Creating Videos ---');
  const videoData = [
    { cz: 'Jak držet háček – základní technika', en: 'How to Hold a Crochet Hook', proj: 0 },
    { cz: 'Řetízková oka – první krok', en: 'Chain Stitches – First Step', proj: 0 },
    { cz: 'Krátký sloupek podrobně', en: 'Single Crochet Explained', proj: 0 },
    { cz: 'Síťová kabelka – celý návod', en: 'Mesh Bag – Full Tutorial', proj: 0 },
    { cz: 'Medvídek Bruno – hlava a tělo', en: 'Bruno Bear – Head and Body', proj: 1 },
    { cz: 'Medvídek Bruno – ruce a nohy', en: 'Bruno Bear – Arms and Legs', proj: 1 },
    { cz: 'Bavlněný klobouk – jak na krempu', en: 'Cotton Hat – How to Make the Brim', proj: 2 },
    { cz: 'Ponožky od špičky k patě', en: 'Socks Toe to Heel', proj: 3 },
    { cz: 'Babiččiny čtverce – spojování', en: 'Granny Squares – Joining', proj: 4 },
    { cz: 'Amigurumi kroužek – začátek', en: 'Magic Ring – Starting Amigurumi', proj: 7 },
  ];
  for (const v of videoData) {
    try {
      const result = await fetchJson(`${API}/videos`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          title_cz: v.cz,
          title_en: v.en,
          youtube_url: `https://www.youtube.com/watch?v=${YT_IDS[videoData.indexOf(v) % YT_IDS.length]}`,
          project_id: seed.projects[v.proj]?.id || null,
          is_active: 1,
        }),
      });
      seed.videos.push(result);
      console.log(`  ✓ Video: ${v.cz}`);
    } catch (err) {
      console.error(`  ✗ Video: ${v.cz} failed: ${err.message}`);
    }
  }

  // ── Report ──
  console.log('\n=== Seed Complete ===');
  console.log(`Product Types: ${types.length}`);
  console.log(`Products: ${seed.products.length}`);
  console.log(`Sets: ${seed.sets.length}`);
  console.log(`Set Variants: ${seed.variants.length}`);
  console.log(`Patterns: ${seed.patterns.length}`);
  console.log(`Posts: ${seed.posts.length}`);
  console.log(`Videos: ${seed.videos.length}`);
  console.log(`Projects: ${seed.projects.length}`);
  console.log(`Categories: ${seed.categories.length}`);

  // ── Validation queries ──
  console.log('\n=== Validation ===\n');

  // Check products have types
  const allProducts = await fetchJson(`${API}/products`, headers(token));
  const orphans = allProducts.filter(p => !p.product_type_id);
  console.log(`Products without type_id: ${orphans.length}`);

  // Check products with color assignments
  const productsWithColors = allProducts.filter(p => {
    // fetch each product's detail to get colors
    return true; // will check inline below
  });

  // Data integrity check
  console.log(`Total public products: ${allProducts.length}`);

  // Set integrity
  for (const set of seed.sets) {
    const detail = await fetchJson(`${API}/sets/${set.id}`, headers(token));
    console.log(`  Set ${detail.title_cz}: ${detail.products?.length || 0} products, ${detail.patterns?.length || 0} patterns`);
  }

  console.log('\n✓ Seed validation complete\n');
}

main().catch(err => {
  console.error('Seed failed:', err);
  process.exit(1);
});
