import axios from 'axios';
import API_ENDPOINT from '../components/config/config';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || API_ENDPOINT,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('paradox-token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export function getApiError(error, fallback = 'Something went wrong.') {
  return (
    error?.response?.data?.message ||
    error?.message ||
    fallback
  );
}

export const otpApi = {
  send: (payload) => api.post('/otp/send', payload).then((res) => res.data),
  verify: (payload) => api.post('/otp/verify', payload).then((res) => res.data),
};

export const userApi = {
  register: (payload) =>
    api.post('/users/register', payload).then((res) => res.data),
  login: (payload) =>
    api.post('/users/login', payload).then((res) => res.data),
  getById: (id) =>
    api.get(`/users/${id}`).then((res) => res.data),
  updateProfile: (id, payload) =>
    api.put(`/users/update/${id}`, payload).then((res) => res.data),
  updateAddress: (id, payload) =>
    api.put(`/users/address/${id}`, payload).then((res) => res.data),
  updatePassword: (id, payload) =>
    api.put(`/users/password/${id}`, payload).then((res) => res.data),
};

export const orderApi = {
  create: (payload) =>
    api.post('/orders/create', payload).then((res) => res.data),
  getByUser: (userId) =>
    api.get(`/orders/user/${userId}`).then((res) => res.data),
  getAll: (email) =>
    api
      .get('/orders', { params: email ? { email } : undefined })
      .then((res) => res.data),
  track: (orderId) =>
    api.get(`/orders/track/${orderId}`).then((res) => res.data),
  cancel: (orderId) =>
    api.put(`/orders/cancel/${orderId}`).then((res) => res.data),
};

export default api;