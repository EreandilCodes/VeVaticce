/* checkout.js — cart & checkout logic */

const API_BASE = window.location.origin + '/api';

export function getCart() {
  return JSON.parse(localStorage.getItem('cart') || '[]');
}

export function setCart(cart) {
  localStorage.setItem('cart', JSON.stringify(cart));
}

export function addToCart(item) {
  const cart = getCart();
  const existing = cart.find(i => i.product_id === item.product_id && i.set_variant_id === item.set_variant_id);
  if (existing) {
    existing.quantity += item.quantity || 1;
  } else {
    cart.push({ ...item, quantity: item.quantity || 1 });
  }
  setCart(cart);
  showToast('Item added to cart', 'success');
}

export function removeFromCart(productId, variantId) {
  let cart = getCart();
  cart = cart.filter(i => !(i.product_id === productId && i.set_variant_id === variantId));
  setCart(cart);
  showToast('Item removed from cart', 'success');
}

export function clearCart() {
  localStorage.removeItem('cart');
}

export function getCartCount() {
  return getCart().reduce((sum, item) => sum + item.quantity, 0);
}

export function getCartTotal() {
  return getCart().reduce((sum, item) => sum + (item.price || 0) * item.quantity, 0);
}

function showToast(message, type = 'info') {
  const toast = document.createElement('div');
  toast.style.cssText = `position:fixed;top:20px;right:20px;padding:12px 20px;border-radius:6px;color:#fff;font-weight:600;z-index:9999;transition:opacity .3s;${type==='error'?'background:#e57373;':'background:#81c784;'}`;
  toast.textContent = message;
  document.body.appendChild(toast);
  setTimeout(() => { toast.style.opacity='0'; setTimeout(()=>toast.remove(),300); }, 3000);
}

export async function submitOrder(orderData) {
  const res = await fetch(`${API_BASE}/orders`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(orderData)
  });
  const contentType = res.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) throw new Error('Unexpected response');
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
  return data;
}
