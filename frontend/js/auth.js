/* auth.js — shared authentication logic */

const API_BASE = window.location.origin + '/api';
const AUTH_MESSAGE_KEY = 'auth_redirect_message';

function showToast(message, type = 'info') {
  const toast = document.createElement('div');
  toast.style.cssText = `position:fixed;top:20px;right:20px;padding:12px 20px;border-radius:6px;color:#fff;font-weight:600;z-index:9999;transition:opacity .3s;${type==='error'?'background:#e57373;':'background:#81c784;'}`;
  toast.textContent = message;
  document.body.appendChild(toast);
  setTimeout(() => { toast.style.opacity='0'; setTimeout(()=>toast.remove(),300); }, 3000);
}

function isAuthRequest(url) {
  return /\/api\/auth\/(login|register)\b/.test(url);
}

export function redirectToLogin(message = 'Your session expired. Please log in again.') {
  localStorage.removeItem('token');
  try {
    sessionStorage.setItem(AUTH_MESSAGE_KEY, message);
  } catch {
    // sessionStorage may be unavailable in some environments
  }
  if (window.location.pathname !== '/login') {
    window.location.href = '/login';
  }
}

export async function safeFetch(url, options = {}) {
  const token = localStorage.getItem('token');
  if (token) {
    options.headers = { ...(options.headers || {}), Authorization: `Bearer ${token}` };
  }
  const res = await fetch(url, options);
  const contentType = res.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    throw new Error('Unexpected response format');
  }
  const data = await res.json();
  if (!res.ok) {
    if (res.status === 401 && !isAuthRequest(url)) {
      redirectToLogin(data.error || 'Your session expired. Please log in again.');
    }
    throw new Error(data.error || `HTTP ${res.status}`);
  }
  return data;
}

export function initAuth() {
  const loginForm = document.getElementById('loginForm');
  const registerForm = document.getElementById('registerForm');

  try {
    const authMessage = sessionStorage.getItem(AUTH_MESSAGE_KEY);
    if (authMessage) {
      sessionStorage.removeItem(AUTH_MESSAGE_KEY);
      showToast(authMessage, 'error');
    }
  } catch {
    // sessionStorage may be unavailable in some environments
  }

  if (loginForm) {
    loginForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const email = document.getElementById('email').value;
      const password = document.getElementById('password').value;
      try {
        const data = await safeFetch(`${API_BASE}/auth/login`, {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password })
        });
        localStorage.setItem('token', data.token);
        showToast('Login successful', 'success');
        window.location.href = '/admin';
      } catch (err) { showToast(err.message || 'Login failed', 'error'); }
    });
  }

  if (registerForm) {
    registerForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const first_name = document.getElementById('first_name').value;
      const last_name = document.getElementById('last_name').value;
      const email = document.getElementById('email').value;
      const password = document.getElementById('password').value;
      try {
        const data = await safeFetch(`${API_BASE}/auth/register`, {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ first_name, last_name, email, password })
        });
        localStorage.setItem('token', data.token);
        showToast('Registration successful', 'success');
        window.location.href = '/admin';
      } catch (err) { showToast(err.message || 'Registration failed', 'error'); }
    });
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initAuth);
} else {
  initAuth();
}
