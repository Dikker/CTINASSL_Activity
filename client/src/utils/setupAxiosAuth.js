import axios from 'axios';

export function clearAuthSession() {
  localStorage.removeItem('paradox-token');
  localStorage.removeItem('paradox-user');
  localStorage.removeItem('paradox-address');
  window.dispatchEvent(new Event('paradox-storage-update'));
}

export function getStoredSession() {
  const token = localStorage.getItem('paradox-token');
  const rawUser = localStorage.getItem('paradox-user');

  if (!token || !rawUser) return null;

  try {
    const user = JSON.parse(rawUser);
    if (!user || (!user._id && !user.email)) return null;
    return { token, user };
  } catch {
    return null;
  }
}

let initialized = false;

export function setupAxiosAuth() {
  if (initialized) return;
  initialized = true;

  axios.interceptors.request.use((config) => {
    const token = localStorage.getItem('paradox-token');
    if (token) {
      config.headers = config.headers || {};
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  });

  axios.interceptors.response.use(
    (response) => response,
    (error) => {
      const status = error?.response?.status;
      const requestUrl = error?.config?.url || '';
      const isAuthEndpoint =
        requestUrl.includes('/users/login') ||
        requestUrl.includes('/users/register') ||
        requestUrl.includes('/users/reset-password') ||
        requestUrl.includes('/otp/');

      if (status === 401 && !isAuthEndpoint) {
        clearAuthSession();
        if (window.location.pathname !== '/') {
          window.location.replace('/');
        }
      }
      return Promise.reject(error);
    }
  );
}