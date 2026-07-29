import { redirectToLogin, safeFetch } from './auth.js';

const API_BASE = window.location.origin + '/api';

let editState = null;

function showToast(message, type = 'success') {
  const existing = document.querySelector('.admin-toast');
  if (existing) existing.remove();
  const toast = document.createElement('div');
  toast.className = 'admin-toast';
  const bg = type === 'error' ? '#B94A42' : type === 'warning' ? '#D99A32' : '#6E8B5D';
  toast.style.cssText = `position:fixed;top:20px;right:20px;padding:14px 22px;border-radius:12px;color:#fff;font-weight:600;z-index:9999;font-size:14px;box-shadow:0 4px 20px rgba(0,0,0,0.15);background:${bg};transition:opacity 0.3s,transform 0.3s;transform:translateY(0);max-width:360px;`;
  toast.textContent = message;
  document.body.appendChild(toast);
  requestAnimationFrame(() => toast.style.opacity = '1');
  setTimeout(() => { toast.style.opacity = '0'; toast.style.transform = 'translateY(-10px)'; setTimeout(() => toast.remove(), 300); }, 3000);
}

const apiEndpoints = {
  pages: '/pages', posts: '/posts', menu: '/menu',
  products: '/products', sets: '/sets', categories: '/categories',
  colors: '/colors', 'digital-patterns': '/digital-patterns',
  'product-types': '/product-types',
  projects: '/projects', videos: '/videos', users: '/users',
  orders: '/orders'
};

const sections = {
  dashboard: { title: 'Dashboard', desc: 'Overview of your store' },
  pages: { title: 'Pages', desc: 'Manage static content pages', table: 'pagesTable', endpoint: '/pages/admin/all', empty: 'No pages yet. Create your first page.', emptyAction: 'Add Page' },
  posts: { title: 'Posts', desc: 'Manage blog posts and articles', table: 'postsTable', endpoint: '/posts/admin/all', empty: 'No posts yet. Write your first post.', emptyAction: 'Add Post' },
  menu: { title: 'Menu', desc: 'Manage navigation menu items', table: 'menuTable', endpoint: '/menu/admin/all', empty: 'No menu items configured.', emptyAction: 'Add Menu Item' },
  uploads: { title: 'Media', desc: 'Upload and manage images', empty: 'No uploads yet. Upload your first image.', emptyAction: 'Upload Image' },
  products: { title: 'Products', desc: 'Manage your product catalog', table: 'productsTable', endpoint: '/products/admin/all', empty: 'No products yet. Add your first product.', emptyAction: 'Add Product' },
  sets: { title: 'Sets / Kits', desc: 'Manage crochet kit sets', table: 'setsTable', endpoint: '/sets/admin/all', empty: 'No sets yet. Create your first kit.', emptyAction: 'Add Set' },
  categories: { title: 'Categories', desc: 'Organize products and projects', table: 'categoriesTable', endpoint: '/categories/admin/all', empty: 'No categories yet.', emptyAction: 'Add Category' },
  colors: { title: 'Colors', desc: 'Manage color definitions', table: 'colorsTable', endpoint: '/colors/admin/all', empty: 'No colors defined.', emptyAction: 'Add Color' },
  'product-types': { title: 'Product Types', desc: 'Manage product categories and types', table: 'productTypesTable', endpoint: '/product-types/admin/all', empty: 'No product types defined.', emptyAction: 'Add Type' },
  'digital-patterns': { title: 'Patterns', desc: 'Manage digital crochet patterns', table: 'patternsTable', endpoint: '/digital-patterns/admin/all', empty: 'No patterns yet.', emptyAction: 'Add Pattern' },
  projects: { title: 'Projects', desc: 'Manage crochet projects', table: 'projectsTable', endpoint: '/projects/admin/all', empty: 'No projects yet.', emptyAction: 'Add Project' },
  videos: { title: 'Videos', desc: 'Manage YouTube tutorial videos', table: 'videosTable', endpoint: '/videos/admin/all', empty: 'No videos yet.', emptyAction: 'Add Video' },
  orders: { title: 'Orders', desc: 'View and manage customer orders', table: 'ordersTable', endpoint: '/orders', empty: 'No orders yet.' },
  newsletter: { title: 'Newsletter', desc: 'Manage email subscribers', table: 'newsletterTable', endpoint: '/newsletter/subscribers', empty: 'No subscribers yet.' },
  users: { title: 'Users', desc: 'Manage user accounts and roles', table: 'usersTable', endpoint: '/users', empty: 'No users found.' }
};

async function initAdmin() {
  const token = localStorage.getItem('token');
  if (!token) {
    redirectToLogin('Please log in to open the admin panel.');
    return;
  }

  try {
    const user = await safeFetch(`${API_BASE}/auth/me`);
    if (!['admin', 'dev', 'superadmin'].includes(user.role)) {
      redirectToLogin('Admin access is required to open the admin panel.');
      return;
    }
  } catch (err) {
    if (window.location.pathname !== '/login') {
      showToast(err.message || 'Authentication failed', 'error');
    }
    return;
  }

  document.body.style.visibility = 'visible';

  document.querySelectorAll('.admin-nav a[data-section]').forEach(link => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      window.location.hash = link.dataset.section;
    });
  });

  window.addEventListener('hashchange', () => {
    navigateToSection(location.hash.replace('#', '') || 'dashboard');
  });

  document.getElementById('modalClose').addEventListener('click', closeModal);
  document.getElementById('modalCancel').addEventListener('click', closeModal);
  document.getElementById('modalOverlay').addEventListener('click', (e) => {
    if (e.target === document.getElementById('modalOverlay')) closeModal();
  });

  document.querySelector('.logout-btn').addEventListener('click', (e) => {
    e.preventDefault();
    localStorage.removeItem('token');
    window.location.href = '/login';
  });

  const sidebarToggle = document.getElementById('sidebarToggle');
  const sidebar = document.querySelector('.admin-sidebar');
  if (sidebarToggle && sidebar) {
    sidebarToggle.addEventListener('click', () => sidebar.classList.toggle('open'));
    document.addEventListener('click', (e) => {
      if (window.innerWidth <= 1024 && !sidebar.contains(e.target) && !sidebarToggle.contains(e.target)) {
        sidebar.classList.remove('open');
      }
    });
  }

  document.getElementById('addNewBtn').addEventListener('click', () => {
    const activeSection = document.querySelector('.admin-section.active');
    if (!activeSection) return;
    const id = activeSection.id.replace('Section','');
    if (id === 'dashboard' || id === 'users' || id === 'orders' || id === 'newsletter') return;
    openModal(id);
  });

  document.getElementById('modalSave').addEventListener('click', handleModalSave);

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeModal();
  });

  navigateToSection(location.hash.replace('#', '') || 'dashboard');
}

function getActionLabel(section) {
  const config = sections[section];
  if (config?.emptyAction) return config.emptyAction;
  return 'Add New';
}

function navigateToSection(section) {
  document.querySelectorAll('.admin-nav a').forEach(l => l.classList.remove('active'));
  const link = document.querySelector(`.admin-nav a[data-section="${section}"]`);
  if (link) link.classList.add('active');
  showSection(section);
  if (window.innerWidth <= 1024) {
    document.querySelector('.admin-sidebar').classList.remove('open');
  }
}

function showSection(section) {
  document.querySelectorAll('.admin-section').forEach(s => s.classList.remove('active'));
  const target = document.getElementById(`${section}Section`);
  if (target) target.classList.add('active');

  const config = sections[section];
  document.getElementById('sectionTitle').textContent = config?.title || section;
  document.getElementById('sectionDesc').textContent = config?.desc || '';

  const addBtn = document.getElementById('addNewBtn');
  const label = getActionLabel(section);
  addBtn.innerHTML = `<i class="fas fa-plus"></i> <span>${label}</span>`;
  const noAdd = ['dashboard', 'users', 'orders', 'newsletter', 'uploads'];
  addBtn.style.display = noAdd.includes(section) ? 'none' : 'inline-flex';

  if (section === 'dashboard') { loadDashboard(); return; }
  if (section === 'uploads') { loadUploads(); return; }
  if (section === 'newsletter') { loadNewsletter(); return; }
  if (section === 'orders') { loadOrders(); return; }
  if (section === 'users') { loadTable(section, 'usersTable', '/users'); return; }
  if (section === 'products') { renderProductTypeTabs(); }

  if (config && config.table) loadTable(section, config.table, config.endpoint, config);
}

async function loadTable(section, tableId, endpoint, config) {
  const tbody = document.getElementById(tableId);
  if (!tbody) return;
  tbody.innerHTML = '<tr><td colspan="99"><div class="loading-dots" style="padding:24px 0;">Loading</div></td></tr>';
  try {
    const items = await safeFetch(`${API_BASE}${endpoint}`);
    if (!items || !items.length) {
      tbody.innerHTML = `<tr><td colspan="99"><div class="admin-empty-state"><div class="admin-empty-state__icon"><i class="fas fa-${getSectionIcon(section)}"></i></div><p>${config?.empty || sections[section]?.empty || 'No items found.'}</p></div></td></tr>`;
      return;
    }
    tbody.innerHTML = items.map(item => renderRow(section, item)).join('');
  } catch (err) {
    tbody.innerHTML = `<tr><td colspan="99"><div class="admin-empty-state"><div class="admin-empty-state__icon" style="color:var(--color-error);"><i class="fas fa-exclamation-triangle"></i></div><p><strong>Error loading data</strong><br><span style="font-size:12px;color:var(--color-text-muted);">${err.message}</span></p></div></td></tr>`;
  }
}

function getSectionIcon(section) {
  const icons = {
    pages: 'file-alt', posts: 'newspaper', menu: 'bars', uploads: 'images',
    products: 'box', sets: 'box-open', categories: 'tags', colors: 'palette',
    'product-types': 'tag', 'digital-patterns': 'file-pdf', projects: 'project-diagram', videos: 'video',
    orders: 'shopping-cart', newsletter: 'envelope', users: 'users'
  };
  return icons[section] || 'circle';
}

function renderRow(section, item) {
  const editAttr = `admin.editItem('${section}', ${item.id})`;
  const delAttr = `admin.deleteItem('${section}', ${item.id})`;
  const editBtn = `<button class="btn btn-ghost btn-xs" onclick="${editAttr}"><i class="fas fa-edit"></i> Edit</button>`;
  const delBtn = `<button class="btn btn-ghost btn-xs" onclick="${delAttr}" style="color:var(--color-error);"><i class="fas fa-trash"></i></button>`;
  const actions = `<div style="display:flex;gap:4px;justify-content:flex-end;">${editBtn}${delBtn}</div>`;
  const imgTmpl = (url) => url ? `<img src="${url}" alt="">` : `<span class="admin-table__no-img"><i class="fas fa-image"></i></span>`;

  switch (section) {
    case 'pages': return `<tr><td class="cell-code">${item.section_key}</td><td>${item.section_title}</td><td>${item.is_active ? '<span class="badge badge-active">Active</span>' : '<span class="badge badge-inactive">Inactive</span>'}</td><td>${item.display_order}</td><td class="cell-actions">${actions}</td></tr>`;
    case 'projects': return `<tr><td class="cell-code">#${item.id}</td><td class="cell-img">${imgTmpl(item.main_image)}</td><td>${item.title_cz}</td><td>${item.difficulty_level_id || '-'}</td><td>${item.is_active ? '<span class="badge badge-active">Active</span>' : '<span class="badge badge-inactive">Inactive</span>'}</td><td class="cell-actions">${actions}</td></tr>`;
    case 'sets': return `<tr><td class="cell-code">#${item.id}</td><td class="cell-img">${imgTmpl(item.main_image)}</td><td>${item.title_cz}</td><td>${item.project_id || '-'}</td><td>${item.is_active ? '<span class="badge badge-active">Active</span>' : '<span class="badge badge-inactive">Inactive</span>'}</td><td class="cell-actions">${actions}</td></tr>`;
    case 'products': return `<tr><td class="cell-code">#${item.id}</td><td class="cell-img">${imgTmpl(item.image_url)}</td><td>${item.title_cz}</td><td><strong>${item.price_czk || 0}</strong> <span class="cell-currency">Kč</span></td><td>${item.stock_quantity || 0}</td><td><span class="badge badge-${item.type}">${item.type}</span></td><td>${item.is_active ? '<span class="badge badge-active">Active</span>' : '<span class="badge badge-inactive">Inactive</span>'}</td><td class="cell-actions">${actions}</td></tr>`;
    case 'categories': return `<tr><td class="cell-code">#${item.id}</td><td>${item.title_cz}</td><td class="cell-code">${item.slug}</td><td>${item.display_order}</td><td>${item.is_active ? '<span class="badge badge-active">Active</span>' : '<span class="badge badge-inactive">Inactive</span>'}</td><td class="cell-actions">${actions}</td></tr>`;
    case 'colors': return `<tr><td class="cell-code">#${item.id}</td><td><span class="color-dot" style="background:${item.hex_code};"></span></td><td>${item.name_cz}</td><td>${item.name_en}</td><td class="cell-code">${item.slug}</td><td>${item.display_order}</td><td>${item.is_active ? '<span class="badge badge-active">Active</span>' : '<span class="badge badge-inactive">Inactive</span>'}</td><td class="cell-actions">${actions}</td></tr>`;
    case 'product-types': return `<tr><td class="cell-code">#${item.id}</td><td>${item.name_cz}</td><td>${item.name_en || '-'}</td><td class="cell-code">${item.slug}</td><td>${item.display_order}</td><td>${item.is_active ? '<span class="badge badge-active">Active</span>' : '<span class="badge badge-inactive">Inactive</span>'}</td><td class="cell-actions">${actions}</td></tr>`;
    case 'digital-patterns': return `<tr><td class="cell-code">#${item.id}</td><td>${item.title_cz}</td><td>${item.project_id || '-'}</td><td><span class="badge badge-info">${item.delivery_mode}</span></td><td>${item.is_active ? '<span class="badge badge-active">Active</span>' : '<span class="badge badge-inactive">Inactive</span>'}</td><td class="cell-actions">${actions}</td></tr>`;
    case 'videos': return `<tr><td class="cell-code">#${item.id}</td><td>${item.title_cz}</td><td class="cell-code">${item.youtube_id || '-'}</td><td>${item.display_order}</td><td>${item.is_active ? '<span class="badge badge-active">Active</span>' : '<span class="badge badge-inactive">Inactive</span>'}</td><td class="cell-actions">${actions}</td></tr>`;
    case 'posts': return `<tr><td class="cell-code">#${item.id}</td><td>${item.title_cz}</td><td class="cell-code">${item.slug}</td><td>${item.is_published ? '<span class="badge badge-active">Published</span>' : '<span class="badge badge-inactive">Draft</span>'}</td><td class="cell-actions">${actions}</td></tr>`;
    case 'orders': return `<tr><td class="cell-code">#${item.id}</td><td>${item.guest_email || item.user_id || '-'}</td><td><strong>${item.total_price}</strong> <span class="cell-currency">Kč</span></td><td>${renderOrderStatusDropdown(item)}</td><td><span class="badge badge-${item.payment_status}">${item.payment_status}</span></td><td>${new Date(item.created_at).toLocaleDateString()}</td><td class="cell-actions"><button class="btn btn-ghost btn-xs" onclick="window.admin.viewOrder(${item.id})"><i class="fas fa-eye"></i> View</button></td></tr>`;
    case 'users': return `<tr><td class="cell-code">#${item.id}</td><td>${item.email}</td><td>${item.first_name || ''} ${item.last_name || ''}</td><td>${renderRoleDropdown(item)}</td><td>${item.is_verified ? '<span class="badge badge-active">Yes</span>' : '<span class="badge badge-inactive">No</span>'}</td><td class="cell-actions">${delBtn}</td></tr>`;
    case 'menu': return `<tr><td class="cell-code">#${item.id}</td><td class="cell-code">${item.menu_key}</td><td>${item.label_cz}</td><td>${item.label_en}</td><td class="cell-code">${item.href}</td><td>${item.display_order}</td><td>${item.is_active ? '<span class="badge badge-active">Active</span>' : '<span class="badge badge-inactive">Inactive</span>'}</td><td class="cell-actions">${actions}</td></tr>`;
    default: return '<tr><td colspan="99">-</td></tr>';
  }
}

function renderOrderStatusDropdown(order) {
  const statuses = ['pending', 'processing', 'shipped', 'delivered', 'cancelled'];
  const opts = statuses.map(s =>
    `<option value="${s}"${s === order.status ? ' selected' : ''}>${s}</option>`
  ).join('');
  return `<select class="order-status-select" data-order-id="${order.id}" onchange="window.admin.changeOrderStatus(${order.id}, this.value)">${opts}</select>`;
}

function renderRoleDropdown(user) {
  if (user.role === 'superadmin') return `<span class="badge badge-role badge-superadmin">superadmin</span>`;
  const roles = ['user', 'admin', 'dev'];
  const opts = roles.map(r =>
    `<option value="${r}"${r === user.role ? ' selected' : ''}>${r}</option>`
  ).join('');
  return `<select class="role-select" data-user-id="${user.id}" onchange="window.admin.changeUserRole(${user.id}, this.value)">${opts}</select>`;
}

async function loadDashboard() {
  const grid = document.getElementById('dashboardGrid');
  if (!grid) return;
  grid.innerHTML = '<div class="dashboard-card loading"><div class="loading-dots">Loading dashboard</div></div>';
  try {
    const [products, sets, orders, users, projects, subscribers] = await Promise.allSettled([
      safeFetch(`${API_BASE}/products/admin/all`),
      safeFetch(`${API_BASE}/sets/admin/all`),
      safeFetch(`${API_BASE}/orders`),
      safeFetch(`${API_BASE}/users`),
      safeFetch(`${API_BASE}/projects/admin/all`),
      safeFetch(`${API_BASE}/newsletter/subscribers`)
    ]);
    grid.innerHTML = renderDashboardCards({ products, sets, orders, users, projects, subscribers });
  } catch (err) {
    grid.innerHTML = `<div class="dashboard-card" style="grid-column:1/-1;text-align:center;padding:40px;"><span style="color:var(--color-error);font-weight:600;">Error:</span> ${err.message}</div>`;
  }
}

function renderDashboardCards(data) {
  const cards = [
    { icon: 'box', label: 'Products', value: data.products.value?.length ?? '-', color: 'rose' },
    { icon: 'box-open', label: 'Sets / Kits', value: data.sets.value?.length ?? '-', color: 'olive' },
    { icon: 'project-diagram', label: 'Projects', value: data.projects.value?.length ?? '-', color: 'sage' },
    { icon: 'shopping-cart', label: 'Orders', value: data.orders.value?.length ?? '-', color: 'mustard' },
    { icon: 'users', label: 'Users', value: data.users.value?.length ?? '-', color: 'info' },
    { icon: 'envelope', label: 'Subscribers', value: data.subscribers.value?.length ?? '-', color: 'rose' }
  ];
  return cards.map(c => `
    <div class="dashboard-card dashboard-card--${c.color}">
      <div class="dashboard-card__icon"><i class="fas fa-${c.icon}"></i></div>
      <div class="dashboard-card__value">${c.value}</div>
      <div class="dashboard-card__label">${c.label}</div>
    </div>
  `).join('');
}

async function loadUploads() {
  const grid = document.getElementById('uploadsGrid');
  if (!grid) return;
  grid.innerHTML = '<div class="loading-dots" style="grid-column:1/-1;text-align:center;padding:40px;color:var(--color-text-muted);">Loading</div>';
  try {
    const files = await safeFetch(`${API_BASE}/uploads`);
    if (!files || !files.length) {
      grid.innerHTML = `<div class="admin-empty-state" style="grid-column:1/-1;"><div class="admin-empty-state__icon"><i class="fas fa-images"></i></div><p>${sections.uploads.empty}</p></div>`;
      return;
    }
    grid.innerHTML = files.map(f => `<div><img src="${f.url}" alt=""><div>${f.filename}</div></div>`).join('');
  } catch (err) {
    grid.innerHTML = `<div style="grid-column:1/-1;text-align:center;padding:40px;"><span style="color:var(--color-error);font-weight:600;">Error:</span> ${err.message}</div>`;
  }
}

async function loadNewsletter() {
  const tbody = document.getElementById('newsletterTable');
  if (!tbody) return;
  tbody.innerHTML = '<tr><td colspan="99"><div class="loading-dots" style="padding:24px 0;">Loading</div></td></tr>';
  try {
    const subscribers = await safeFetch(`${API_BASE}/newsletter/subscribers`);
    if (!subscribers || !subscribers.length) {
      tbody.innerHTML = `<tr><td colspan="99"><div class="admin-empty-state"><div class="admin-empty-state__icon"><i class="fas fa-envelope"></i></div><p>${sections.newsletter.empty}</p></div></td></tr>`;
      return;
    }
    tbody.innerHTML = subscribers.map(s => `<tr><td class="cell-code">#${s.id}</td><td>${s.email}</td><td><span class="badge badge-${s.status}">${s.status}</span></td><td>${s.language || '-'}</td><td>${new Date(s.created_at).toLocaleDateString()}</td></tr>`).join('');
  } catch (err) {
    tbody.innerHTML = `<tr><td colspan="99"><div class="admin-empty-state"><div class="admin-empty-state__icon" style="color:var(--color-error);"><i class="fas fa-exclamation-triangle"></i></div><p><strong>Error loading data</strong><br><span style="font-size:12px;color:var(--color-text-muted);">${err.message}</span></p></div></td></tr>`;
  }
}

async function loadOrders() {
  const tbody = document.getElementById('ordersTable');
  if (!tbody) return;
  tbody.innerHTML = '<tr><td colspan="99"><div class="loading-dots" style="padding:24px 0;">Loading</div></td></tr>';
  try {
    const orders = await safeFetch(`${API_BASE}/orders`);
    if (!orders || !orders.length) {
      tbody.innerHTML = `<tr><td colspan="99"><div class="admin-empty-state"><div class="admin-empty-state__icon"><i class="fas fa-shopping-cart"></i></div><p>${sections.orders.empty}</p></div></td></tr>`;
      return;
    }
    tbody.innerHTML = orders.map(o => renderRow('orders', o)).join('');
  } catch (err) {
    tbody.innerHTML = `<tr><td colspan="99"><div class="admin-empty-state"><div class="admin-empty-state__icon" style="color:var(--color-error);"><i class="fas fa-exclamation-triangle"></i></div><p><strong>Error loading data</strong><br><span style="font-size:12px;color:var(--color-text-muted);">${err.message}</span></p></div></td></tr>`;
  }
}

function openModal(section) {
  const config = sections[section];
  document.getElementById('modalTitle').textContent = 'New ' + (config?.title || section);
  document.getElementById('modalBody').innerHTML = buildForm(section);
  document.getElementById('modalOverlay').classList.add('active');
  const body = document.getElementById('modalBody');
  if (body.querySelector('.lang-tabs')) initLangTabs(body);
  if (section === 'products') {
    loadProductTypeOptions();
    loadColorCheckboxes();
  }
  if (section === 'colors') {
    initColorPicker();
  }
  if (section === 'sets') {
    initSetAutocomplete();
  }
}

function closeModal() {
  document.getElementById('modalOverlay').classList.remove('active');
  editState = null;
}

async function handleModalSave() {
  const section = editState?.section || document.querySelector('.admin-section.active')?.id.replace('Section', '');
  if (!section || section === 'dashboard') return;

  const data = collectFormData();
  if (!data) return;

  if (!validateForm(section, data)) return;

  const endpoint = apiEndpoints[section];
  if (!endpoint) { showToast('Unknown section type', 'error'); return; }

  const isEdit = editState && editState.id;
  const url = `${API_BASE}${endpoint}${isEdit ? `/${editState.id}` : ''}`;
  const method = isEdit ? 'PUT' : 'POST';

  try {
    await safeFetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    showToast(isEdit ? 'Updated successfully' : 'Created successfully');
    closeModal();
    showSection(section);
  } catch (err) {
    showToast(err.message || 'Save failed', 'error');
  }
}

function isValidHex(hex) {
  return /^#[0-9A-Fa-f]{6}$/.test(hex);
}

function validateForm(section, data) {
  const required = {
    pages: ['section_key', 'section_title_cz'],
    posts: ['title_cz'],
    products: ['title_cz'],
    projects: ['title_cz'],
    sets: ['title_cz'],
    categories: ['title_cz', 'slug'],
    colors: ['name_cz', 'slug', 'hex_code'],
    'digital-patterns': ['title_cz'],
    'product-types': ['name_cz', 'slug'],
    videos: ['title_cz', 'youtube_url'],
    menu: ['menu_key', 'label_cz', 'href']
  };
  const fields = required[section] || [];
  const labels = { section_key: 'Section Key', section_title_cz: 'Czech Section Title', title_cz: 'Czech Title', name_cz: 'Czech Name', label_cz: 'Czech Label', slug: 'Slug', hex_code: 'Hex Code', youtube_url: 'YouTube URL', menu_key: 'Menu Key', href: 'Link (Href)' };
  for (const f of fields) {
    if (!data[f] || !data[f].toString().trim()) {
      showToast(`${labels[f] || f.replace(/_/g, ' ')} is required`, 'error');
      return false;
    }
  }
  if (section === 'colors' && data.hex_code && !isValidHex(data.hex_code.trim())) {
    showToast('Invalid HEX code. Use format #RRGGBB (e.g. #FF00AA)', 'error');
    return false;
  }
  return true;
}

function collectFormData() {
  const body = document.getElementById('modalBody');
  const data = {};
  const arrayFields = ['color_ids', 'product_ids', 'pattern_ids'];
  const seen = {};
  const inputs = body.querySelectorAll('input:not([type="file"]):not([type="checkbox"]), select, textarea');
  inputs.forEach(el => {
    if (el.name) {
      if (arrayFields.includes(el.name)) {
        if (!data[el.name]) data[el.name] = [];
        data[el.name].push(Number(el.value) || el.value);
      } else {
        data[el.name] = el.value;
      }
    }
  });
  body.querySelectorAll('input[type="checkbox"]').forEach(el => {
    if (!el.name) return;
    if (el.name === 'color_ids') {
      if (!data.color_ids) data.color_ids = [];
      if (el.checked) data.color_ids.push(Number(el.value));
    } else {
      data[el.name] = el.checked ? 1 : 0;
    }
  });
  return data;
}

function imageField(name, label) {
  return `<div class="form-group"><label class="form-label">${label}</label><div style="display:flex;gap:8px;"><input name="${name}" class="form-input" style="flex:1" placeholder="https://..."><button type="button" class="btn btn-secondary btn-sm" onclick="window.admin.openGalleryPicker('${name}')" style="white-space:nowrap;flex-shrink:0;min-height:36px;"><i class="fas fa-images"></i> Browse</button></div></div>`;
}

function langTabHeader() {
  return '<div class="lang-tabs"><button type="button" class="lang-tab lang-tab--cz active" data-lang="cz">CZ</button><button type="button" class="lang-tab lang-tab--en" data-lang="en">EN</button></div>';
}

function langPanel(lang, content) {
  const active = lang === 'cz' ? ' active' : '';
  return `<div class="lang-panel lang-panel--${lang}${active}">${content}</div>`;
}

function initLangTabs(container) {
  container.querySelectorAll('.lang-tab').forEach(tab => {
    tab.addEventListener('click', function() {
      const lang = this.dataset.lang;
      container.querySelectorAll('.lang-tab').forEach(t => t.classList.remove('active'));
      this.classList.add('active');
      container.querySelectorAll('.lang-panel').forEach(p => p.classList.remove('active'));
      const panel = container.querySelector(`.lang-panel--${lang}`);
      if (panel) panel.classList.add('active');
    });
  });
}

function buildForm(section) {
  const cz = (fields) => langPanel('cz', fields);
  const en = (fields) => langPanel('en', fields);
  const forms = {
    pages: langTabHeader() +
      cz(`
        <div class="form-group"><label class="form-label">Section Title *</label><input name="section_title_cz" class="form-input" placeholder="Czech title"></div>
        <div class="form-group"><label class="form-label">Content</label><textarea name="content_cz" class="form-textarea" rows="4" placeholder="Czech content..."></textarea></div>
      `) +
      en(`
        <div class="form-group"><label class="form-label">Section Title</label><input name="section_title_en" class="form-input" placeholder="English title"></div>
        <div class="form-group"><label class="form-label">Content</label><textarea name="content_en" class="form-textarea" rows="4" placeholder="English content..."></textarea></div>
      `) +
      `<div class="form-group"><label class="form-label">Section Key *</label><input name="section_key" class="form-input" placeholder="e.g. about, contact"></div>
      ${imageField('image_url', 'Image URL')}
      <div class="form-group"><label class="form-label">Display Order</label><input name="display_order" class="form-input" type="number" placeholder="0"></div>
      <div class="form-group"><label class="form-check"><input name="is_active" type="checkbox" checked> Active</label></div>`,
    posts: langTabHeader() +
      cz(`
        <div class="form-group"><label class="form-label">Title *</label><input name="title_cz" class="form-input" placeholder="Czech title"></div>
        <div class="form-group"><label class="form-label">Content</label><textarea name="content_cz" class="form-textarea" rows="5" placeholder="Czech content..."></textarea></div>
        <div class="form-group"><label class="form-label">Excerpt</label><textarea name="excerpt_cz" class="form-textarea" rows="2" placeholder="Czech excerpt"></textarea></div>
      `) +
      en(`
        <div class="form-group"><label class="form-label">Title</label><input name="title_en" class="form-input" placeholder="English title"></div>
        <div class="form-group"><label class="form-label">Content</label><textarea name="content_en" class="form-textarea" rows="5" placeholder="English content..."></textarea></div>
        <div class="form-group"><label class="form-label">Excerpt</label><textarea name="excerpt_en" class="form-textarea" rows="2" placeholder="English excerpt"></textarea></div>
      `) +
      `${imageField('image_url', 'Image URL')}
      <div class="form-group"><label class="form-check"><input name="is_published" type="checkbox"> Published</label></div>`,
    projects: langTabHeader() +
      cz(`
        <div class="form-group"><label class="form-label">Title *</label><input name="title_cz" class="form-input" placeholder="Czech title"></div>
        <div class="form-group"><label class="form-label">Description</label><textarea name="description_cz" class="form-textarea" rows="3" placeholder="Czech description"></textarea></div>
      `) +
      en(`
        <div class="form-group"><label class="form-label">Title</label><input name="title_en" class="form-input" placeholder="English title"></div>
        <div class="form-group"><label class="form-label">Description</label><textarea name="description_en" class="form-textarea" rows="3" placeholder="English description"></textarea></div>
      `) +
      `<div class="form-row">
        <div class="form-group"><label class="form-label">Difficulty Level</label><select name="difficulty_level_id" class="form-select"><option value="">Select...</option><option value="1">Beginner</option><option value="2">Easy</option><option value="3">Intermediate</option><option value="4">Advanced</option></select></div>
        <div class="form-group"><label class="form-label">Season</label><select name="season" class="form-select"><option value="">Any</option><option value="spring">Spring</option><option value="summer">Summer</option><option value="autumn">Autumn</option><option value="winter">Winter</option></select></div>
      </div>
      <div class="form-row">
        <div class="form-group"><label class="form-label">Estimated Time</label><input name="estimated_time" class="form-input" placeholder="e.g. 2 hours"></div>
        <div class="form-group"><label class="form-label">Display Order</label><input name="display_order" class="form-input" type="number" placeholder="0"></div>
      </div>
      ${imageField('main_image', 'Main Image URL')}
      <div class="form-group"><label class="form-check"><input name="is_featured" type="checkbox"> Featured</label></div>
      <div class="form-group"><label class="form-check"><input name="is_active" type="checkbox" checked> Active</label></div>`,
    products: langTabHeader() +
      cz(`
        <div class="form-group"><label class="form-label">Title *</label><input name="title_cz" class="form-input" placeholder="Czech title"></div>
        <div class="form-group"><label class="form-label">Description</label><textarea name="description_cz" class="form-textarea" rows="3" placeholder="Czech description"></textarea></div>
      `) +
      en(`
        <div class="form-group"><label class="form-label">Title</label><input name="title_en" class="form-input" placeholder="English title"></div>
        <div class="form-group"><label class="form-label">Description</label><textarea name="description_en" class="form-textarea" rows="3" placeholder="English description"></textarea></div>
      `) +
      `<div class="form-row">
        <div class="form-group"><label class="form-label">Price (CZK)</label><input name="price_czk" class="form-input" type="number" step="0.01" placeholder="0"></div>
        <div class="form-group"><label class="form-label">Stock</label><input name="stock_quantity" class="form-input" type="number" placeholder="0"></div>
      </div>
      <div class="form-row">
        <div class="form-group"><label class="form-label">Product Type</label><select name="product_type_id" id="productTypeSelect" class="form-select"><option value="">Loading...</option></select></div>
        <div class="form-group"><label class="form-label">Category ID</label><input name="category_id" class="form-input" type="number" placeholder="0"></div>
      </div>
      <div class="form-row">
        <div class="form-group"><label class="form-label">SKU</label><input name="sku" class="form-input" placeholder="e.g. YRN-001"></div>
        <div class="form-group"><label class="form-label">Slug</label><input name="slug" class="form-input" placeholder="auto-generated if empty"></div>
      </div>
      ${imageField('image_url', 'Image URL')}
      <div class="form-group"><label class="form-label">Delivery Type</label><select name="delivery_type" class="form-select"><option value="physical">Physical</option><option value="digital">Digital</option></select></div>
      <div class="form-group" id="productColorsContainer"><label class="form-label">Colors</label><div id="productColorCheckboxes" style="display:flex;flex-wrap:wrap;gap:8px;margin-top:4px;"></div><label class="form-check" style="margin-top:8px;"><input type="checkbox" id="noColorCheckbox" checked> No Color</label></div>
      <div class="form-group"><label class="form-check"><input name="is_featured" type="checkbox"> Featured</label></div>
      <div class="form-group"><label class="form-check"><input name="is_active" type="checkbox" checked> Active</label></div>`,
    'product-types': langTabHeader() +
      cz(`
        <div class="form-group"><label class="form-label">Name *</label><input name="name_cz" class="form-input" placeholder="Czech name"></div>
      `) +
      en(`
        <div class="form-group"><label class="form-label">Name</label><input name="name_en" class="form-input" placeholder="English name"></div>
      `) +
      `<div class="form-group"><label class="form-label">Slug *</label><input name="slug" class="form-input" placeholder="type-slug"></div>
      <div class="form-group"><label class="form-label">Display Order</label><input name="display_order" class="form-input" type="number" placeholder="0"></div>
      <div class="form-group"><label class="form-check"><input name="is_active" type="checkbox" checked> Active</label></div>`,
    sets: langTabHeader() +
      cz(`
        <div class="form-group"><label class="form-label">Title *</label><input name="title_cz" class="form-input" placeholder="Czech title"></div>
        <div class="form-group"><label class="form-label">Description</label><textarea name="description_cz" class="form-textarea" rows="3" placeholder="Czech description"></textarea></div>
        <div class="form-group"><label class="form-label">What's Inside</label><textarea name="what_is_inside_cz" class="form-textarea" rows="3" placeholder="What's inside (CZ)"></textarea></div>
      `) +
      en(`
        <div class="form-group"><label class="form-label">Title</label><input name="title_en" class="form-input" placeholder="English title"></div>
        <div class="form-group"><label class="form-label">Description</label><textarea name="description_en" class="form-textarea" rows="3" placeholder="English description"></textarea></div>
        <div class="form-group"><label class="form-label">What's Inside</label><textarea name="what_is_inside_en" class="form-textarea" rows="3" placeholder="What's inside (EN)"></textarea></div>
      `) +
      `<div class="form-group"><label class="form-label">Project ID</label><input name="project_id" class="form-input" type="number" placeholder="0"></div>
      <div class="form-row">
        <div class="form-group"><label class="form-label">Difficulty Level</label><select name="difficulty_level_id" class="form-select"><option value="">Select...</option><option value="1">Beginner</option><option value="2">Easy</option><option value="3">Intermediate</option><option value="4">Advanced</option></select></div>
        <div class="form-group"><label class="form-label">Estimated Time</label><input name="estimated_time" class="form-input" placeholder="e.g. 2 hours"></div>
      </div>
      <div class="form-group"><label class="form-label">Products in Set</label><div id="setProductsContainer"><div class="autocomplete-wrapper"><input type="text" id="setProductAutocomplete" class="form-input" placeholder="Search products..."><div class="autocomplete-dropdown" id="setProductDropdown"></div></div><div id="setProductList" class="selected-list"></div></div></div>
      <div class="form-group"><label class="form-label">Patterns in Set</label><div id="setPatternsContainer"><div class="autocomplete-wrapper"><input type="text" id="setPatternAutocomplete" class="form-input" placeholder="Search patterns..."><div class="autocomplete-dropdown" id="setPatternDropdown"></div></div><div id="setPatternList" class="selected-list"></div></div></div>
      ${imageField('main_image', 'Main Image URL')}
      <div class="form-group"><label class="form-check"><input name="is_featured" type="checkbox"> Featured</label></div>
      <div class="form-group"><label class="form-check"><input name="is_active" type="checkbox" checked> Active</label></div>`,
    categories: langTabHeader() +
      cz(`
        <div class="form-group"><label class="form-label">Title *</label><input name="title_cz" class="form-input" placeholder="Czech title"></div>
        <div class="form-group"><label class="form-label">Description</label><textarea name="description_cz" class="form-textarea" rows="2" placeholder="Czech description"></textarea></div>
      `) +
      en(`
        <div class="form-group"><label class="form-label">Title</label><input name="title_en" class="form-input" placeholder="English title"></div>
        <div class="form-group"><label class="form-label">Description</label><textarea name="description_en" class="form-textarea" rows="2" placeholder="English description"></textarea></div>
      `) +
      `<div class="form-group"><label class="form-label">Slug *</label><input name="slug" class="form-input" placeholder="url-friendly-name"></div>
      <div class="form-row">
        <div class="form-group"><label class="form-label">Parent ID</label><input name="parent_id" class="form-input" type="number" placeholder="0"></div>
        <div class="form-group"><label class="form-label">Display Order</label><input name="display_order" class="form-input" type="number" placeholder="0"></div>
      </div>
      ${imageField('image_url', 'Image URL')}
      <div class="form-group"><label class="form-check"><input name="is_active" type="checkbox" checked> Active</label></div>`,
    colors: langTabHeader() +
      cz(`
        <div class="form-group"><label class="form-label">Name *</label><input name="name_cz" class="form-input" placeholder="Czech name"></div>
      `) +
      en(`
        <div class="form-group"><label class="form-label">Name</label><input name="name_en" class="form-input" placeholder="English name"></div>
      `) +
      `<div class="form-group"><label class="form-label">Slug *</label><input name="slug" class="form-input" placeholder="color-name"></div>
      <div class="form-group"><label class="form-label">Hex Code *</label><div class="color-picker-row"><input type="color" id="colorPicker" class="color-picker-input" value="#FFFFFF" title="Click to pick a color"><input name="hex_code" id="hexInput" class="form-input color-hex-input" placeholder="#FFFFFF" maxlength="7"><span class="color-dot color-preview" id="colorPreview" style="background:#ffffff;"></span></div><div id="hexError" class="form-error" style="display:none;">Invalid HEX code. Use format #RRGGBB (e.g. #FF00AA)</div></div>
      <div class="form-group"><label class="form-label">Display Order</label><input name="display_order" class="form-input" type="number" placeholder="0"></div>
      <div class="form-group"><label class="form-check"><input name="is_active" type="checkbox" checked> Active</label></div>`,
    'digital-patterns': langTabHeader() +
      cz(`
        <div class="form-group"><label class="form-label">Title *</label><input name="title_cz" class="form-input" placeholder="Czech title"></div>
      `) +
      en(`
        <div class="form-group"><label class="form-label">Title</label><input name="title_en" class="form-input" placeholder="English title"></div>
      `) +
      `<div class="form-row">
        <div class="form-group"><label class="form-label">Project ID</label><input name="project_id" class="form-input" type="number" placeholder="0"></div>
        <div class="form-group"><label class="form-label">Delivery Mode</label><select name="delivery_mode" class="form-select"><option value="download">Download</option><option value="email">Email</option></select></div>
      </div>
      <div class="form-group"><label class="form-label">File URL</label><input name="file_url" class="form-input" placeholder="https://...pdf"></div>
      <div class="form-group"><label class="form-check"><input name="is_active" type="checkbox" checked> Active</label></div>`,
    videos: langTabHeader() +
      cz(`
        <div class="form-group"><label class="form-label">Title *</label><input name="title_cz" class="form-input" placeholder="Czech title"></div>
      `) +
      en(`
        <div class="form-group"><label class="form-label">Title</label><input name="title_en" class="form-input" placeholder="English title"></div>
      `) +
      `<div class="form-group"><label class="form-label">YouTube URL *</label><input name="youtube_url" class="form-input" placeholder="https://youtube.com/watch?v=..."></div>
      <div class="form-row">
        <div class="form-group"><label class="form-label">Project ID</label><input name="project_id" class="form-input" type="number" placeholder="0"></div>
        <div class="form-group"><label class="form-label">Display Order</label><input name="display_order" class="form-input" type="number" placeholder="0"></div>
      </div>
      <div class="form-group"><label class="form-check"><input name="is_active" type="checkbox" checked> Active</label></div>`,
    menu: langTabHeader() +
      cz(`
        <div class="form-group"><label class="form-label">Label *</label><input name="label_cz" class="form-input" placeholder="Czech label"></div>
      `) +
      en(`
        <div class="form-group"><label class="form-label">Label</label><input name="label_en" class="form-input" placeholder="English label"></div>
      `) +
      `<div class="form-group"><label class="form-label">Menu Key *</label><input name="menu_key" class="form-input" placeholder="e.g. main, footer"></div>
      <div class="form-group"><label class="form-label">Link (Href) *</label><input name="href" class="form-input" placeholder="/some-page"></div>
      <div class="form-row">
        <div class="form-group"><label class="form-label">Icon</label><input name="icon" class="form-input" placeholder="fa-shopping-cart"></div>
        <div class="form-group"><label class="form-label">Display Order</label><input name="display_order" class="form-input" type="number" placeholder="0"></div>
      </div>
      <div class="form-group"><label class="form-check"><input name="is_active" type="checkbox" checked> Active</label></div>`,
    orders: '<div class="admin-empty-state"><p>Select an order to view details. Order status can be changed using the dropdown.</p></div>',
    users: '<div class="admin-empty-state"><p>User roles can be managed directly from the table. Use the role dropdown to change permissions.</p></div>',
    newsletter: '<div class="admin-empty-state"><p>Subscribers are managed through the newsletter signup form on the public site. Use the table above to view current subscribers and their status.</p></div>',
    uploads: '<div class="admin-empty-state"><p>Use the upload form above to add images.</p></div>'
  };
  return forms[section] || '<p class="admin-empty-state">Form not available for this section.</p>';
}

async function loadProductTypeOptions() {
  try {
    const types = await safeFetch(`${API_BASE}/product-types`);
    const select = document.getElementById('productTypeSelect');
    if (!select) return;
    select.innerHTML = '<option value="">Select type...</option>' + types.map(t => `<option value="${t.id}">${t.name_cz} (${t.name_en})</option>`).join('');
  } catch (e) {
    const select = document.getElementById('productTypeSelect');
    if (select) select.innerHTML = '<option value="">Error loading types</option>';
  }
}

async function loadColorCheckboxes() {
  const container = document.getElementById('productColorCheckboxes');
  if (!container) return;
  try {
    const colors = await safeFetch(`${API_BASE}/colors`);
    container.innerHTML = colors.map(c => `
      <label class="form-check color-checkbox">
        <input type="checkbox" name="color_ids" value="${c.id}">
        <span class="color-dot" style="background:${c.hex_code};"></span> ${c.name_cz}
      </label>
    `).join('');
    const noColor = document.getElementById('noColorCheckbox');
    if (noColor) {
      noColor.addEventListener('change', function() {
        if (this.checked) {
          container.querySelectorAll('input[name="color_ids"]').forEach(cb => cb.checked = false);
        }
      });
      container.querySelectorAll('input[name="color_ids"]').forEach(cb => {
        cb.addEventListener('change', function() {
          if (this.checked) noColor.checked = false;
        });
      });
    }
  } catch (e) {
    container.innerHTML = '<span style="color:var(--color-error);font-size:13px;">Failed to load colors</span>';
  }
}

function initColorPicker() {
  const picker = document.getElementById('colorPicker');
  const hexInput = document.getElementById('hexInput');
  const preview = document.getElementById('colorPreview');
  const error = document.getElementById('hexError');
  if (!picker || !hexInput || !preview || !error) return;

  function setPreview(color) {
    preview.style.background = color;
  }

  function showError(show) {
    error.style.display = show ? 'block' : 'none';
    hexInput.classList.toggle('form-input--error', show);
  }

  function syncFromHex() {
    const val = hexInput.value.trim();
    if (isValidHex(val)) {
      showError(false);
      setPreview(val);
      picker.value = val;
    } else if (val === '') {
      showError(false);
      hexInput.classList.remove('form-input--error');
    } else {
      showError(true);
    }
  }

  function syncFromPicker() {
    const val = picker.value;
    hexInput.value = val;
    showError(false);
    setPreview(val);
  }

  picker.addEventListener('input', syncFromPicker);
  hexInput.addEventListener('input', syncFromHex);

  syncFromHex();
}

function createAutocomplete(inputId, dropdownId, endpoint, onSelect) {
  const input = document.getElementById(inputId);
  const dropdown = document.getElementById(dropdownId);
  if (!input || !dropdown) return;
  let timer = null;
  input.addEventListener('input', () => {
    clearTimeout(timer);
    const val = input.value.trim();
    if (val.length < 2) { dropdown.innerHTML = ''; dropdown.classList.remove('active'); return; }
    timer = setTimeout(async () => {
      try {
        const results = await safeFetch(`${API_BASE}${endpoint}?search=${encodeURIComponent(val)}`);
        if (!results || !results.length) {
          dropdown.innerHTML = '<div class="autocomplete-item disabled">No results</div>';
        } else {
          dropdown.innerHTML = results.map(r =>
            `<div class="autocomplete-item" data-id="${r.id}" data-name="${r.title_cz || r.name_cz || r.title}">${r.title_cz || r.name_cz || r.title}${r.title_en ? ' (' + r.title_en + ')' : ''}</div>`
          ).join('');
          dropdown.querySelectorAll('.autocomplete-item').forEach(el => {
            el.addEventListener('click', () => {
              onSelect({ id: Number(el.dataset.id), name: el.dataset.name });
              input.value = '';
              dropdown.innerHTML = '';
              dropdown.classList.remove('active');
            });
          });
        }
        dropdown.classList.add('active');
      } catch (e) {
        dropdown.innerHTML = '<div class="autocomplete-item disabled">Error loading</div>';
      }
    }, 250);
  });
  document.addEventListener('click', (e) => {
    if (!input.contains(e.target) && !dropdown.contains(e.target)) {
      dropdown.classList.remove('active');
    }
  });
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { dropdown.classList.remove('active'); input.blur(); }
  });
}

async function renderProductTypeTabs() {
  const tableCard = document.querySelector('#productsSection .admin-card');
  if (!tableCard) return;
  let tabBar = tableCard.querySelector('.product-type-tabs');
  if (!tabBar) {
    tabBar = document.createElement('div');
    tabBar.className = 'product-type-tabs';
    tableCard.insertBefore(tabBar, tableCard.firstChild);
  }
  try {
    const types = await safeFetch(`${API_BASE}/product-types`);
    const allTypes = [{ id: null, name_cz: 'All', name_en: 'All' }, ...types];
    const activeType = tabBar.dataset.activeType;
    tabBar.innerHTML = allTypes.map(t =>
      `<button type="button" class="product-type-tab${(!activeType && t.id === null) || activeType == t.id ? ' active' : ''}" data-type-id="${t.id ?? ''}">${t.name_cz}</button>`
    ).join('');
    tabBar.querySelectorAll('.product-type-tab').forEach(btn => {
      btn.addEventListener('click', () => {
        tabBar.querySelectorAll('.product-type-tab').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        tabBar.dataset.activeType = btn.dataset.typeId;
        const typeId = btn.dataset.typeId;
        const endpoint = typeId ? `/products/admin/all?product_type_id=${typeId}` : '/products/admin/all';
        loadTable('products', 'productsTable', endpoint, sections.products);
      });
    });
  } catch (e) {
    tabBar.innerHTML = '';
  }
}

function initSetAutocomplete() {
  createAutocomplete('setProductAutocomplete', 'setProductDropdown', '/products', (item) => {
    const list = document.getElementById('setProductList');
    if (list && !list.querySelector(`[data-item-id="${item.id}"]`)) {
      list.innerHTML += `<div class="selected-item" data-item-id="${item.id}"><span>${item.name}</span><input type="hidden" name="product_ids" value="${item.id}"><button type="button" class="selected-item-remove" onclick="this.parentElement.remove()">&times;</button></div>`;
    }
  });
  createAutocomplete('setPatternAutocomplete', 'setPatternDropdown', '/digital-patterns', (item) => {
    const list = document.getElementById('setPatternList');
    if (list && !list.querySelector(`[data-item-id="${item.id}"]`)) {
      list.innerHTML += `<div class="selected-item" data-item-id="${item.id}"><span>${item.name}</span><input type="hidden" name="pattern_ids" value="${item.id}"><button type="button" class="selected-item-remove" onclick="this.parentElement.remove()">&times;</button></div>`;
    }
  });
}

window.admin = {
  editItem: async (section, id) => {
    editState = { section, id };
    openModal(section);
    document.getElementById('modalTitle').textContent = `Edit ${sections[section]?.title || section} #${id}`;

    const itemEndpoint = {
      projects: `${API_BASE}/projects/${id}`,
      sets: `${API_BASE}/sets/${id}`,
      'digital-patterns': `${API_BASE}/digital-patterns/${id}`,
      videos: `${API_BASE}/videos/${id}`,
      products: `${API_BASE}/products/${id}`
    }[section];

    if (itemEndpoint) {
      try {
        const item = await safeFetch(itemEndpoint);
        const body = document.getElementById('modalBody');
        Object.keys(item).forEach(key => {
          if (key === 'products' || key === 'patterns') return;
          const input = body.querySelector(`[name="${key}"]`);
          if (input) {
            if (input.type === 'checkbox') {
              input.checked = !!item[key];
            } else {
              input.value = item[key] ?? '';
            }
          }
        });
        if (section === 'products' && item.colors && item.colors.length) {
          const noColor = document.getElementById('noColorCheckbox');
          if (noColor) noColor.checked = false;
          await new Promise(r => setTimeout(r, 50));
          item.colors.forEach(c => {
            const cb = body.querySelector(`input[name="color_ids"][value="${c.id}"]`);
            if (cb) cb.checked = true;
          });
        }
        if (section === 'sets') {
          const productList = document.getElementById('setProductList');
          if (productList && item.products) {
            item.products.forEach(p => {
              if (!productList.querySelector(`[data-item-id="${p.id}"]`)) {
                productList.innerHTML += `<div class="selected-item" data-item-id="${p.id}"><span>${p.title_cz}</span><input type="hidden" name="product_ids" value="${p.id}"><button type="button" class="selected-item-remove" onclick="this.parentElement.remove()">&times;</button></div>`;
              }
            });
          }
          const patternList = document.getElementById('setPatternList');
          if (patternList && item.patterns) {
            item.patterns.forEach(p => {
              if (!patternList.querySelector(`[data-item-id="${p.id}"]`)) {
                patternList.innerHTML += `<div class="selected-item" data-item-id="${p.id}"><span>${p.title_cz}</span><input type="hidden" name="pattern_ids" value="${p.id}"><button type="button" class="selected-item-remove" onclick="this.parentElement.remove()">&times;</button></div>`;
              }
            });
          }
        }
      } catch (e) {
        // Pre-population failed — form stays empty, user can fill manually
      }
    }
  },
  deleteItem: async (section, id) => {
    if (!confirm('Are you sure you want to delete this item? This action cannot be undone.')) return;
    const endpoint = apiEndpoints[section];
    if (!endpoint) { showToast('Unknown section type', 'error'); return; }
    try {
      await safeFetch(`${API_BASE}${endpoint}/${id}`, { method: 'DELETE' });
      showToast('Deleted successfully');
      showSection(section);
    } catch (err) {
      showToast(err.message || 'Delete failed', 'error');
    }
  },
  viewOrder: async (id) => {
    try {
      const order = await safeFetch(`${API_BASE}/orders/${id}`);
      const body = document.getElementById('modalBody');
      body.innerHTML = `
        <div style="display:grid;gap:12px;">
          <div><strong>Order #${order.id}</strong></div>
          <div>Customer: ${order.guest_email || 'User #' + order.user_id}</div>
          <div>Total: <strong>${order.total_price} Kč</strong></div>
          <div>Status: <span class="badge badge-${order.status}">${order.status}</span></div>
          <div>Payment: <span class="badge badge-${order.payment_status}">${order.payment_status}</span></div>
          <div>Date: ${new Date(order.created_at).toLocaleDateString()}</div>
          ${order.items ? `<div><strong>Items:</strong><ul style="margin-top:8px;list-style:none;">${order.items.map(i => `<li style="padding:4px 0;border-bottom:1px solid var(--color-border);display:flex;justify-content:space-between;"><span>${i.product_name || i.title_cz || 'Item'}</span><span>${i.quantity}x ${i.unit_price || i.price_czk || 0} Kč</span></li>`).join('')}</ul></div>` : ''}
        </div>`;
      document.getElementById('modalTitle').textContent = `Order #${id}`;
      document.getElementById('modalOverlay').classList.add('active');
      editState = null;
    } catch (err) {
      showToast(err.message || 'Failed to load order', 'error');
    }
  },
  changeOrderStatus: async (id, status) => {
    try {
      await safeFetch(`${API_BASE}/orders/${id}/status`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status })
      });
      showToast(`Order #${id} status updated to ${status}`);
    } catch (err) {
      showToast(err.message || 'Failed to update status', 'error');
      showSection('orders');
    }
  },
  uploadImage: async () => {
    const input = document.getElementById('uploadFileInput');
    const progress = document.getElementById('uploadProgress');
    if (!input || !input.files || !input.files[0]) {
      showToast('Select an image file first', 'warning');
      return;
    }
    const file = input.files[0];
    const maxSize = 10 * 1024 * 1024;
    if (file.size > maxSize) {
      showToast('File too large (max 10 MB)', 'error');
      return;
    }
    const formData = new FormData();
    formData.append('image', file);
    if (progress) { progress.style.display = 'block'; progress.textContent = 'Uploading...'; }
    try {
      await safeFetch(`${API_BASE}/upload/image`, { method: 'POST', body: formData });
      showToast('Image uploaded successfully');
      if (progress) { progress.style.display = 'none'; }
      input.value = '';
      loadUploads();
    } catch (err) {
      showToast(err.message || 'Upload failed', 'error');
      if (progress) { progress.textContent = 'Upload failed'; }
    }
  },
  openGalleryPicker: async (inputName) => {
    const existing = document.querySelector('.gallery-picker');
    if (existing) existing.remove();
    try {
      const files = await safeFetch(`${API_BASE}/uploads`);
      if (!files || !files.length) {
        showToast('No images uploaded yet', 'warning');
        return;
      }
      const overlay = document.createElement('div');
      overlay.className = 'gallery-picker';
      overlay.innerHTML = `
        <div class="gallery-picker__overlay"></div>
        <div class="gallery-picker__modal">
          <div class="gallery-picker__header">
            <h3>Select Image</h3>
            <button type="button" class="gallery-picker__close"><i class="fas fa-times"></i></button>
          </div>
          <div class="gallery-picker__grid">
            ${files.map(f => `
              <div class="gallery-picker__item" data-url="${f.url}">
                <img src="${f.url}" alt="${f.filename}">
                <span>${f.filename}</span>
              </div>
            `).join('')}
          </div>
        </div>
      `;
      document.body.appendChild(overlay);
      overlay.querySelector('.gallery-picker__overlay').addEventListener('click', () => overlay.remove());
      overlay.querySelector('.gallery-picker__close').addEventListener('click', () => overlay.remove());
      overlay.querySelectorAll('.gallery-picker__item').forEach(item => {
        item.addEventListener('click', () => {
          const input = document.querySelector(`[name="${inputName}"]`);
          if (input) input.value = item.dataset.url;
          overlay.remove();
        });
      });
      const escHandler = (e) => {
        if (e.key === 'Escape') { overlay.remove(); document.removeEventListener('keydown', escHandler); }
      };
      document.addEventListener('keydown', escHandler);
    } catch (err) {
      showToast(err.message || 'Failed to load gallery', 'error');
    }
  },
  changeUserRole: async (id, role) => {
    try {
      await safeFetch(`${API_BASE}/users/${id}/role`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role })
      });
      showToast(`User role updated to ${role}`);
    } catch (err) {
      showToast(err.message || 'Failed to update role', 'error');
      showSection('users');
    }
  }
};

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initAdmin);
} else {
  initAdmin();
}
