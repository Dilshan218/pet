import axios from 'axios';

const API_BASE = 'http://localhost:3001/api';

const api = axios.create({
  baseURL: API_BASE,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.hash = '#/login';
    }
    return Promise.reject(err);
  }
);

export const auth = {
  login: (email, password) => api.post('/auth/login', { email, password }),
  signup: (name, email, password) => api.post('/auth/signup', { name, email, password }),
};

export const products = {
  getAll: (params) => api.get('/products', { params }),
  create: (data) => api.post('/products', data),
  update: (id, data) => api.put(`/products/${id}`, data),
  delete: (id) => api.delete(`/products/${id}`),
};

export const billing = {
  getBills: () => api.get('/billing'),
  getBillItems: (billId) => api.get(`/billing/${billId}/items`),
  createBill: (payload) => api.post('/billing', payload),
  getStats: () => api.get('/billing/stats'),
};

export const vaccinations = {
  list: (params) => api.get('/vaccinations', { params }),
  getPending: (params) => api.get('/vaccinations/pending', { params }),
  create: (data) => api.post('/vaccinations', data),
};

export const analytics = {
  getStats: () => api.get('/analytics')
};

export default api;
