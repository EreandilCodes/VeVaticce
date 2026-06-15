/* public.js — public website logic */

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

function renderProductCard(item) {
  const img = item.main_image || item.image_url || 'https://placehold.co/300x200?text=Ve+Vaticce';
  return `
    <div class="product-card">
      <img src="${img}" alt="${item.title_cz || item.title}" loading="lazy">
      <div class="body">
        <div class="title">${item.title_cz || item.title}</div>
        <div class="price">${item.price_czk || 0} Kč</div>
      </div>
    </div>
  `;
}

async function loadFeaturedSets() {
  const container = document.getElementById('featuredSets');
  if (!container) return;
  try {
    const sets = await safeFetch(`${API_BASE}/sets?is_featured=true`);
    container.innerHTML = sets.length ? sets.map(renderProductCard).join('') : '<p>No featured sets yet.</p>';
  } catch (err) { console.error(err); }
}

async function loadBeginnerFriendly() {
  const container = document.getElementById('beginnerFriendly');
  if (!container) return;
  try {
    const sets = await safeFetch(`${API_BASE}/sets?is_active=true`);
    container.innerHTML = sets.length ? sets.slice(0, 4).map(renderProductCard).join('') : '<p>No sets available.</p>';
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
      <div class="product-card">
        <img src="${p.image_url || 'https://placehold.co/300x200?text=Blog'}" alt="${p.title_cz}" loading="lazy">
        <div class="body">
          <div class="title">${p.title_cz}</div>
        </div>
      </div>
    `).join('');
  } catch (err) { console.error(err); }
}

function initPublic() {
  loadFeaturedSets();
  loadBeginnerFriendly();
  loadColors();
  loadBlogPreview();

  const newsletterForm = document.getElementById('newsletterForm');
  if (newsletterForm) {
    newsletterForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const email = newsletterForm.querySelector('input[type="email"]').value;
      try {
        await fetch(`${API_BASE}/newsletter/subscribe`, {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, language: 'en' })
        });
        showToast('Thank you for subscribing!', 'success');
        newsletterForm.reset();
      } catch (err) { showToast('Subscription failed', 'error'); }
    });
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initPublic);
} else {
  initPublic();
}
