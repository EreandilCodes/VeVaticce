/* admin.js — Admin panel logic */

import { safeFetch } from './auth.js';

const API_BASE = window.location.origin + '/api';

// ── Section switching ──
const sections = {
  pages: { title: 'Pages', table: 'pagesTable', endpoint: '/pages/admin/all' },
  projects: { title: 'Projects', table: 'projectsTable', endpoint: '/projects/admin/all' },
  sets: { title: 'Sets / Kits', table: 'setsTable', endpoint: '/sets/admin/all' },
  products: { title: 'Products', table: 'productsTable', endpoint: '/products/admin/all' },
  categories: { title: 'Categories', table: 'categoriesTable', endpoint: '/categories/admin/all' },
  colors: { title: 'Colors', table: 'colorsTable', endpoint: '/colors/admin/all' },
  'digital-patterns': { title: 'Digital Patterns', table: 'patternsTable', endpoint: '/digital-patterns/admin/all' },
  videos: { title: 'Videos', table: 'videosTable', endpoint: '/videos/admin/all' },
  posts: { title: 'Posts', table: 'postsTable', endpoint: '/posts/admin/all' },
  uploads: { title: 'Media', endpoint: '/uploads' },
  orders: { title: 'Orders', table: 'ordersTable', endpoint: '/orders' },
  users: { title: 'Users', table: 'usersTable', endpoint: '/users' },
  newsletter: { title: 'Newsletter', table: 'newsletterTable', endpoint: '/newsletter/subscribers' },
  menu: { title: 'Menu', table: 'menuTable', endpoint: '/menu/admin/all' },
  settings: { title: 'Settings' }
};

function initAdmin() {
  // Check auth
  const token = localStorage.getItem('token');
  if (!token) { window.location.href = '/login'; return; }
  document.body.style.visibility = 'visible';

  // Sidebar navigation
  document.querySelectorAll('.admin-nav a[data-section]').forEach(link => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      const section = link.dataset.section;
      showSection(section);
      document.querySelectorAll('.admin-nav a').forEach(l => l.classList.remove('active'));
      link.classList.add('active');
    });
  });

  // Logout
  document.querySelector('.logout-btn').addEventListener('click', (e) => {
    e.preventDefault();
    localStorage.removeItem('token');
    window.location.href = '/login';
  });

  // Add New button
  document.getElementById('addNewBtn').addEventListener('click', () => {
    const activeSection = document.querySelector('.admin-section.active');
    if (!activeSection) return;
    const id = activeSection.id.replace('Section','');
    openModal(id);
  });

  // Modal close
  document.getElementById('modalClose').addEventListener('click', closeModal);
  document.getElementById('modalCancel').addEventListener('click', closeModal);
  document.getElementById('modalOverlay').addEventListener('click', (e) => { if (e.target === document.getElementById('modalOverlay')) closeModal(); });

  // Initial section
  showSection('pages');
}

function showSection(section) {
  document.querySelectorAll('.admin-section').forEach(s => s.classList.remove('active'));
  const target = document.getElementById(`${section}Section`);
  if (target) target.classList.add('active');
  document.getElementById('sectionTitle').textContent = sections[section].title;

  if (section === 'uploads') { loadUploads(); return; }
  if (section === 'settings') { return; }
  if (section === 'newsletter') { loadNewsletter(); return; }

  const config = sections[section];
  if (config && config.table) loadTable(section, config.table, config.endpoint);
}

async function loadTable(section, tableId, endpoint) {
  const tbody = document.getElementById(tableId);
  if (!tbody) return;
  tbody.innerHTML = '<tr><td colspan="99">Loading...</td></tr>';
  try {
    const items = await safeFetch(`${API_BASE}${endpoint}`);
    if (!items.length) { tbody.innerHTML = '<tr><td colspan="99">No items found.</td></tr>'; return; }
    tbody.innerHTML = items.map(item => renderRow(section, item)).join('');
  } catch (err) {
    tbody.innerHTML = `<tr><td colspan="99" style="color:#e57373;">Error: ${err.message}</td></tr>`;
  }
}

function renderRow(section, item) {
  switch (section) {
    case 'pages': return `<tr><td>${item.section_key}</td><td>${item.section_title}</td><td>${item.is_active ? '<span class="badge badge-active">Active</span>' : '<span class="badge badge-inactive">Inactive</span>'}</td><td>${item.display_order}</td><td><button class="btn-secondary" onclick="admin.editPage(${item.id})">Edit</button></td></tr>`;
    case 'projects': return `<tr><td>${item.id}</td><td><img src="${item.main_image || ''}" alt="" style="width:48px;height:48px;object-fit:cover;border-radius:4px;"></td><td>${item.title_cz}</td><td>${item.difficulty_level_id || '-'}</td><td>${item.is_active ? '<span class="badge badge-active">Active</span>' : '<span class="badge badge-inactive">Inactive</span>'}</td><td><button class="btn-secondary" onclick="admin.editProject(${item.id})">Edit</button></td></tr>`;
    case 'sets': return `<tr><td>${item.id}</td><td><img src="${item.main_image || ''}" alt="" style="width:48px;height:48px;object-fit:cover;border-radius:4px;"></td><td>${item.title_cz}</td><td>${item.project_id || '-'}</td><td>${item.price_czk || 0} Kč</td><td>${item.stock_quantity || 0}</td><td>${item.is_active ? '<span class="badge badge-active">Active</span>' : '<span class="badge badge-inactive">Inactive</span>'}</td><td><button class="btn-secondary" onclick="admin.editSet(${item.id})">Edit</button></td></tr>`;
    case 'products': return `<tr><td>${item.id}</td><td><img src="${item.image_url || ''}" alt="" style="width:48px;height:48px;object-fit:cover;border-radius:4px;"></td><td>${item.title_cz}</td><td>${item.price_czk || 0} Kč</td><td>${item.stock_quantity || 0}</td><td>${item.type}</td><td>${item.is_active ? '<span class="badge badge-active">Active</span>' : '<span class="badge badge-inactive">Inactive</span>'}</td><td><button class="btn-secondary" onclick="admin.editProduct(${item.id})">Edit</button></td></tr>`;
    case 'categories': return `<tr><td>${item.id}</td><td>${item.title_cz}</td><td>${item.slug}</td><td>${item.display_order}</td><td>${item.is_active ? '<span class="badge badge-active">Active</span>' : '<span class="badge badge-inactive">Inactive</span>'}</td><td><button class="btn-secondary" onclick="admin.editCategory(${item.id})">Edit</button></td></tr>`;
    case 'colors': return `<tr><td>${item.id}</td><td><span style="display:inline-block;width:20px;height:20px;border-radius:50%;background:${item.hex_code};"></span></td><td>${item.name_cz}</td><td>${item.name_en}</td><td>${item.slug}</td><td>${item.display_order}</td><td>${item.is_active ? '<span class="badge badge-active">Active</span>' : '<span class="badge badge-inactive">Inactive</span>'}</td><td><button class="btn-secondary" onclick="admin.editColor(${item.id})">Edit</button></td></tr>`;
    case 'digital-patterns': return `<tr><td>${item.id}</td><td>${item.title_cz}</td><td>${item.project_id || '-'}</td><td>${item.delivery_mode}</td><td>${item.is_active ? '<span class="badge badge-active">Active</span>' : '<span class="badge badge-inactive">Inactive</span>'}</td><td><button class="btn-secondary" onclick="admin.editPattern(${item.id})">Edit</button></td></tr>`;
    case 'videos': return `<tr><td>${item.id}</td><td>${item.title_cz}</td><td>${item.youtube_id || '-'}</td><td>${item.display_order}</td><td>${item.is_active ? '<span class="badge badge-active">Active</span>' : '<span class="badge badge-inactive">Inactive</span>'}</td><td><button class="btn-secondary" onclick="admin.editVideo(${item.id})">Edit</button></td></tr>`;
    case 'posts': return `<tr><td>${item.id}</td><td>${item.title_cz}</td><td>${item.slug}</td><td>${item.is_published ? '<span class="badge badge-active">Published</span>' : '<span class="badge badge-inactive">Draft</span>'}</td><td><button class="btn-secondary" onclick="admin.editPost(${item.id})">Edit</button></td></tr>`;
    case 'orders': return `<tr><td>${item.id}</td><td>${item.guest_email || item.user_id || '-'}</td><td>${item.total_price} Kč</td><td>${item.status}</td><td>${item.payment_status}</td><td>${new Date(item.created_at).toLocaleDateString()}</td><td><button class="btn-secondary">View</button></td></tr>`;
    case 'users': return `<tr><td>${item.id}</td><td>${item.email}</td><td>${item.first_name} ${item.last_name}</td><td>${item.role}</td><td>${item.is_verified ? '<span class="badge badge-active">Yes</span>' : '<span class="badge badge-inactive">No</span>'}</td><td><button class="btn-secondary">Edit</button></td></tr>`;
    case 'menu': return `<tr><td>${item.id}</td><td>${item.menu_key}</td><td>${item.label_cz}</td><td>${item.label_en}</td><td>${item.href}</td><td>${item.display_order}</td><td>${item.is_active ? '<span class="badge badge-active">Active</span>' : '<span class="badge badge-inactive">Inactive</span>'}</td><td><button class="btn-secondary">Edit</button></td></tr>`;
    default: return '<tr><td colspan="99">-</td></tr>';
  }
}

async function loadUploads() {
  const grid = document.getElementById('uploadsGrid');
  if (!grid) return;
  grid.innerHTML = 'Loading...';
  try {
    const files = await safeFetch(`${API_BASE}/uploads`);
    grid.innerHTML = files.map(f => `<div style="background:#fff;padding:8px;border-radius:8px;text-align:center;border:1px solid var(--border);"><img src="${f.url}" style="width:100%;height:120px;object-fit:cover;border-radius:4px;margin-bottom:8px;"><div style="font-size:.8rem;overflow:hidden;text-overflow:ellipsis;">${f.filename}</div></div>`).join('');
  } catch (err) { grid.innerHTML = 'Error loading uploads.'; }
}

async function loadNewsletter() {
  const tbody = document.getElementById('newsletterTable');
  if (!tbody) return;
  tbody.innerHTML = '<tr><td colspan="99">Loading...</td></tr>';
  try {
    const subscribers = await safeFetch(`${API_BASE}/newsletter/subscribers`);
    if (!subscribers.length) { tbody.innerHTML = '<tr><td colspan="99">No subscribers yet.</td></tr>'; return; }
    tbody.innerHTML = subscribers.map(s => `<tr><td>${s.id}</td><td>${s.email}</td><td>${s.status}</td><td>${s.language}</td><td>${new Date(s.created_at).toLocaleDateString()}</td></tr>`).join('');
  } catch (err) { tbody.innerHTML = `<tr><td colspan="99" style="color:#e57373;">Error: ${err.message}</td></tr>`; }
}

// ── Modal helpers ──
function openModal(section) {
  document.getElementById('modalTitle').textContent = 'Add New ' + (sections[section]?.title || section);
  document.getElementById('modalBody').innerHTML = '<p>Form will be loaded here...</p>';
  document.getElementById('modalOverlay').classList.add('active');
}

function closeModal() {
  document.getElementById('modalOverlay').classList.remove('active');
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initAdmin);
} else {
  initAdmin();
}

window.admin = { editPage: (id)=>{}, editProject: (id)=>{}, editSet: (id)=>{}, editProduct: (id)=>{}, editCategory: (id)=>{}, editColor: (id)=>{}, editPattern: (id)=>{}, editVideo: (id)=>{}, editPost: (id)=>{} };
