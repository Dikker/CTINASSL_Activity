export const CART_KEY = 'paradox-cart';
export const ORDERS_KEY = 'paradox-orders';
export const LAST_ORDER_KEY = 'paradox-last-order';

function getScopedStorageKey(key) {
  if (key !== CART_KEY && key !== ORDERS_KEY) return key;

  try {
    const rawUser = localStorage.getItem('paradox-user');
    const user = rawUser ? JSON.parse(rawUser) : null;
    const scope = user?._id || user?.email?.toLowerCase()?.trim() || 'guest';
    return `${key}:${scope}`;
  } catch {
    return `${key}:guest`;
  }
}

export function readStorage(key, fallback) {
  try {
    const scopedKey = getScopedStorageKey(key);
    const raw = localStorage.getItem(scopedKey);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

export function saveStorage(key, value) {
  const scopedKey = getScopedStorageKey(key);
  localStorage.setItem(scopedKey, JSON.stringify(value));
  window.dispatchEvent(new Event('paradox-storage-update'));
}

export function money(value) {
  return `₱${Number(value || 0).toLocaleString('en-PH', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function cartTotal(items) {
  return items.reduce((sum, item) => sum + item.price * item.quantity, 0);
}

export function cartCount(items) {
  return items.reduce((sum, item) => sum + item.quantity, 0);
}