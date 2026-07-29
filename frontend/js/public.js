/* public.js — public website logic */

import { addToCart, getCartCount } from './checkout.js';

const API_BASE = window.location.origin + '/api';

function showToast(message, type = 'info') {
  const toast = document.createElement('div');
  toast.style.cssText = `position:fixed;top:20px;right:20px;padding:12px 20px;border-radius:6px;color:#fff;font-weight:600;z-index:9999;transition:opacity .3s;${type==='error'?'background:#e57373;':'background:#81c784;'}`;
  toast.textContent = message;
  document.body.appendChild(toast);
  setTimeout(() => { toast.style.opacity='0'; setTimeout(()=>toast.remove(),300); }, 3000);
}

async function safeFetch(url) {
  const res = await fetch(url);
  const contentType = res.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) throw new Error('Unexpected response');
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
  return data;
}

function updateCartBadge() {
  document.querySelectorAll('.cart-badge').forEach(el => {
    const count = getCartCount();
    el.textContent = count;
    el.style.display = count > 0 ? 'flex' : 'none';
  });
}

function renderProductCard(item) {
  const img = item.image_url || 'https://placehold.co/300x200?text=Ve+Vaticce';
  const slug = item.slug || item.id;
  const price = item.price_czk || 0;
  return `
    <div class="card card-product hover-lift" data-product-id="${item.id}">
      <a href="/#product/${slug}" class="card-product__image">
        <img src="${img}" alt="${item.title_cz || item.title}" loading="lazy">
      </a>
      <div class="card-product__body">
        <a href="/#product/${slug}" class="card-product__title">${item.title_cz || item.title}</a>
        <div class="card-product__price">${price} Kč</div>
        <button class="btn btn-primary btn-small buy-btn" data-type="product" data-id="${item.id}" data-price="${price}" data-title="${item.title_cz || item.title}" data-img="${img}" style="margin-top:12px;width:100%;">Add to Cart</button>
      </div>
    </div>
  `;
}

function renderSetCard(item) {
  const img = item.main_image || 'https://placehold.co/300x200?text=Ve+Vaticce';
  const slug = item.slug || item.id;
  return `
    <div class="card card-product hover-lift" data-set-id="${item.id}">
      <a href="/#set/${slug}" class="card-product__image">
        <img src="${img}" alt="${item.title_cz || item.title}" loading="lazy">
      </a>
      <div class="card-product__body">
        <a href="/#set/${slug}" class="card-product__title">${item.title_cz || item.title}</a>
        <button class="btn btn-primary btn-small buy-set-btn" data-set-id="${item.id}" data-title="${item.title_cz || item.title}" data-img="${img}" style="margin-top:12px;width:100%;">Add to Cart</button>
      </div>
    </div>
  `;
}

function attachBuyHandlers(container) {
  container.querySelectorAll('.buy-btn').forEach(btn => {
    btn.addEventListener('click', async (e) => {
      e.preventDefault();
      const id = Number(btn.dataset.id);
      const price = Number(btn.dataset.price);
      const title = btn.dataset.title;
      const img = btn.dataset.img;
      addToCart({ product_id: id, price, title, image_url: img, product_type: 'product' });
      updateCartBadge();
      showToast(`${title} added to cart`, 'success');
    });
  });

  container.querySelectorAll('.buy-set-btn').forEach(btn => {
    btn.addEventListener('click', async (e) => {
      e.preventDefault();
      const setId = Number(btn.dataset.setId);
      const title = btn.dataset.title;
      try {
        const variants = await safeFetch(`${API_BASE}/variants?set_id=${setId}`);
        if (variants && variants.length > 0) {
          const variant = variants[0];
          addToCart({ set_variant_id: variant.id, price: variant.price_czk || 0, title, image_url: variant.image_url || btn.dataset.img, product_type: 'set_variant' });
        } else {
          addToCart({ set_variant_id: null, price: 0, title, image_url: btn.dataset.img, product_type: 'set_variant' });
        }
        updateCartBadge();
        showToast(`${title} added to cart`, 'success');
      } catch (err) {
        showToast('Failed to add set to cart', 'error');
      }
    });
  });
}

async function showProductDetail(slug) {
  const main = document.getElementById('app');
  main.innerHTML = '<div style="text-align:center;padding:80px 0;"><i class="fas fa-spinner fa-spin" style="font-size:2rem;"></i></div>';
  try {
    const products = await safeFetch(`${API_BASE}/products?slug=${slug}`);
    if (!products || products.length === 0) {
      main.innerHTML = '<div style="text-align:center;padding:80px 0;"><h2>Product not found</h2><a href="/" class="btn btn-primary" style="margin-top:16px;">Back to Shop</a></div>';
      return;
    }
    const p = products[0];
    const colors = p.colors || [];
    const price = p.price_czk || 0;
    const img = p.image_url || 'https://placehold.co/600x400?text=Ve+Vaticce';
    main.innerHTML = `
      <div class="container" style="padding:48px 0;">
        <div class="product-detail">
          <div class="product-gallery__main">
            <img src="${img}" alt="${p.title_cz || p.title}" style="width:100%;">
          </div>
          <div class="product-purchase">
            <h1 style="margin-bottom:8px;">${p.title_cz || p.title}</h1>
            ${p.title_en ? `<p style="color:var(--color-text-muted);margin-bottom:16px;">${p.title_en}</p>` : ''}
            <div class="card-product__price" style="font-size:1.8rem;margin-bottom:24px;">${price} Kč</div>
            ${colors.length > 0 ? `<div class="color-swatches" style="margin-bottom:24px;">${colors.map(c => `<span class="color-swatch" style="background:${c.hex_code};" title="${c.name_cz}"></span>`).join('')}</div>` : ''}
            ${p.description_cz ? `<p style="color:var(--color-text-muted);margin-bottom:24px;">${p.description_cz}</p>` : ''}
            <button class="btn btn-primary btn-large buy-btn" data-type="product" data-id="${p.id}" data-price="${price}" data-title="${p.title_cz || p.title}" data-img="${img}" style="width:100%;">Add to Cart</button>
            <a href="/" class="btn btn-ghost" style="width:100%;margin-top:8px;">Continue Shopping</a>
          </div>
        </div>
      </div>
    `;
    attachBuyHandlers(main);
  } catch (err) {
    main.innerHTML = '<div style="text-align:center;padding:80px 0;"><h2>Error loading product</h2><a href="/" class="btn btn-primary" style="margin-top:16px;">Back to Shop</a></div>';
  }
}

async function showSetDetail(slug) {
  const main = document.getElementById('app');
  main.innerHTML = '<div style="text-align:center;padding:80px 0;"><i class="fas fa-spinner fa-spin" style="font-size:2rem;"></i></div>';
  try {
    const sets = await safeFetch(`${API_BASE}/sets?slug=${slug}`);
    if (!sets || sets.length === 0) {
      main.innerHTML = '<div style="text-align:center;padding:80px 0;"><h2>Set not found</h2><a href="/" class="btn btn-primary" style="margin-top:16px;">Back to Shop</a></div>';
      return;
    }
    const s = sets[0];
    const img = s.main_image || 'https://placehold.co/600x400?text=Ve+Vaticce';
    const products = s.products || [];
    const patterns = s.patterns || [];

    let priceHtml = '';
    try {
      const variants = await safeFetch(`${API_BASE}/variants?set_id=${s.id}`);
      if (variants && variants.length > 0) {
        const minPrice = Math.min(...variants.map(v => v.price_czk || 0));
        priceHtml = `<div class="card-product__price" style="font-size:1.8rem;margin-bottom:24px;">from ${minPrice} Kč</div>`;
      }
    } catch (e) { /* ignore */ }

    main.innerHTML = `
      <div class="container" style="padding:48px 0;">
        <div class="product-detail">
          <div class="product-gallery__main">
            <img src="${img}" alt="${s.title_cz || s.title}" style="width:100%;">
          </div>
          <div class="product-purchase">
            <h1 style="margin-bottom:8px;">${s.title_cz || s.title}</h1>
            ${s.title_en ? `<p style="color:var(--color-text-muted);margin-bottom:16px;">${s.title_en}</p>` : ''}
            ${priceHtml}
            ${s.description_cz ? `<p style="color:var(--color-text-muted);margin-bottom:24px;">${s.description_cz}</p>` : ''}
            ${products.length > 0 ? `<div style="margin-bottom:16px;"><strong>Includes:</strong><ul style="margin-top:8px;">${products.map(pr => `<li>${pr.title_cz || pr.title}</li>`).join('')}</ul></div>` : ''}
            ${patterns.length > 0 ? `<div style="margin-bottom:16px;"><strong>Patterns:</strong><ul style="margin-top:8px;">${patterns.map(pt => `<li>${pt.title_cz || pt.title}</li>`).join('')}</ul></div>` : ''}
            <button class="btn btn-primary btn-large buy-set-btn" data-set-id="${s.id}" data-title="${s.title_cz || s.title}" data-img="${img}" style="width:100%;">Add to Cart</button>
            <a href="/" class="btn btn-ghost" style="width:100%;margin-top:8px;">Continue Shopping</a>
          </div>
        </div>
      </div>
    `;
    attachBuyHandlers(main);
  } catch (err) {
    main.innerHTML = '<div style="text-align:center;padding:80px 0;"><h2>Error loading set</h2><a href="/" class="btn btn-primary" style="margin-top:16px;">Back to Shop</a></div>';
  }
}

function handleHash() {
  const hash = window.location.hash.slice(1);
  if (hash.startsWith('product/')) {
    showProductDetail(hash.slice(8));
    return true;
  }
  if (hash.startsWith('set/')) {
    showSetDetail(hash.slice(4));
    return true;
  }
  return false;
}

async function loadFeaturedSets() {
  const container = document.getElementById('featuredSets');
  if (!container) return;
  try {
    const sets = await safeFetch(`${API_BASE}/sets?is_featured=true`);
    container.innerHTML = sets.length ? sets.map(renderSetCard).join('') : '<p style="text-align:center;padding:40px 0;">No featured sets yet.</p>';
    attachBuyHandlers(container);
  } catch (err) { console.error(err); }
}

async function loadBeginnerFriendly() {
  const container = document.getElementById('beginnerFriendly');
  if (!container) return;
  try {
    const sets = await safeFetch(`${API_BASE}/sets?is_active=true`);
    container.innerHTML = sets.length ? sets.slice(0, 4).map(renderSetCard).join('') : '<p style="text-align:center;padding:40px 0;">No sets available.</p>';
    attachBuyHandlers(container);
  } catch (err) { console.error(err); }
}

async function loadColors() {
  const container = document.getElementById('colorPicker');
  if (!container) return;
  try {
    const colors = await safeFetch(`${API_BASE}/colors`);
    container.innerHTML = colors.map(c => `
      <a href="/shop/sets?color=${c.slug}" title="${c.name_en}" style="display:flex;flex-direction:column;align-items:center;gap:4px;text-decoration:none;">
        <span class="color-swatch" style="background:${c.hex_code};width:40px;height:40px;border-radius:50%;box-shadow:0 0 0 2px #fff,0 0 0 3px var(--border);"></span>
        <span style="font-size:.75rem;color:var(--text-light);">${c.name_en}</span>
      </a>
    `).join('');
  } catch (err) { console.error(err); }
}

async function loadBlogPreview() {
  const container = document.getElementById('blogPreview');
  if (!container) return;
  try {
    const posts = await safeFetch(`${API_BASE}/posts?is_published=true`);
    container.innerHTML = posts.slice(0, 3).map(p => `
      <div class="card card-product hover-lift">
        <div class="card-product__image">
          <img src="${p.image_url || 'https://placehold.co/300x200?text=Blog'}" alt="${p.title_cz}" loading="lazy">
        </div>
        <div class="card-product__body">
          <div class="card-product__title">${p.title_cz}</div>
        </div>
      </div>
    `).join('');
  } catch (err) { console.error(err); }
}

function initPublic() {
  updateCartBadge();

  if (!handleHash()) {
    loadFeaturedSets();
    loadBeginnerFriendly();
    loadColors();
    loadBlogPreview();
  }

  window.addEventListener('hashchange', () => {
    handleHash();
    updateCartBadge();
  });

  const newsletterForm = document.getElementById('newsletterForm');
  if (newsletterForm) {
    newsletterForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const email = newsletterForm.querySelector('input[type="email"]').value;
      try {
        await fetch(`${API_BASE}/newsletter/subscribe`, {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, language: 'cz' })
        });
        showToast('Thank you for subscribing!', 'success');
        newsletterForm.reset();
      } catch (err) { showToast('Subscription failed', 'error'); }
    });
  }
}

document.addEventListener('DOMContentLoaded', () => {
  if (window.location.pathname === '/en') {
    document.documentElement.lang = 'en';
  }
  initPublic();
});
