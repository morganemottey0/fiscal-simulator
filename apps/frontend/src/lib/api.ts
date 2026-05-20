import axios from 'axios';
import { useAuthStore } from '../stores/authStore';

const api = axios.create({
  baseURL: '/api',
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config) => {
  const token = useAuthStore.getState().accessToken;
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

let isRefreshing = false;
let refreshQueue: Array<(token: string) => void> = [];

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    if (error.response?.status === 401 && !originalRequest._retry) {
      const { refreshToken, setTokens, logout } = useAuthStore.getState();

      if (!refreshToken) {
        logout();
        return Promise.reject(error);
      }

      if (isRefreshing) {
        return new Promise((resolve) => {
          refreshQueue.push((token: string) => {
            originalRequest.headers.Authorization = `Bearer ${token}`;
            resolve(api(originalRequest));
          });
        });
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        const response = await axios.post('/api/auth/refresh', { refreshToken });
        const { access_token, refresh_token } = response.data;
        setTokens(access_token, refresh_token);
        refreshQueue.forEach((cb) => cb(access_token));
        refreshQueue = [];
        originalRequest.headers.Authorization = `Bearer ${access_token}`;
        return api(originalRequest);
      } catch {
        logout();
        return Promise.reject(error);
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(error);
  },
);

export default api;

// Auth
export const authApi = {
  register: (data: { email: string; password: string; firstName: string; lastName: string }) =>
    api.post('/auth/register', data).then((r) => r.data),
  login: (data: { email: string; password: string }) =>
    api.post('/auth/login', data).then((r) => r.data),
  refresh: (refreshToken: string) =>
    api.post('/auth/refresh', { refreshToken }).then((r) => r.data),
  logout: (refreshToken: string) =>
    api.post('/auth/logout', { refreshToken }).then((r) => r.data),
  me: () => api.get('/auth/me').then((r) => r.data),
};

// Simulations
export const simulationsApi = {
  create: (data: any) => api.post('/simulations', data).then((r) => r.data),
  list: (page = 1, limit = 20) =>
    api.get(`/simulations?page=${page}&limit=${limit}`).then((r) => r.data),
  get: (id: string) => api.get(`/simulations/${id}`).then((r) => r.data),
  update: (id: string, data: { name: string }) =>
    api.patch(`/simulations/${id}`, data).then((r) => r.data),
  delete: (id: string) => api.delete(`/simulations/${id}`).then((r) => r.data),
  downloadPdf: async (id: string, filename: string) => {
    const token = useAuthStore.getState().accessToken;
    const response = await fetch(`/api/simulations/${id}/pdf`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const blob = await response.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  },
};

// Presets
export const presetsApi = {
  list: () => api.get('/presets').then((r) => r.data),
  get: (id: string) => api.get(`/presets/${id}`).then((r) => r.data),
};

// Admin
export const adminApi = {
  users: (page = 1, limit = 20, search?: string) => {
    const params = new URLSearchParams({ page: String(page), limit: String(limit) });
    if (search) params.set('search', search);
    return api.get(`/admin/users?${params}`).then((r) => r.data);
  },
  getUser: (id: string) => api.get(`/admin/users/${id}`).then((r) => r.data),
  changeRole: (id: string, role: string) =>
    api.patch(`/admin/users/${id}/role`, { role }).then((r) => r.data),
  deleteUser: (id: string) => api.delete(`/admin/users/${id}`).then((r) => r.data),
  simulations: (page = 1, limit = 20) =>
    api.get(`/admin/simulations?page=${page}&limit=${limit}`).then((r) => r.data),
  stats: () => api.get('/admin/stats').then((r) => r.data),
  createPreset: (data: any) => api.post('/admin/presets', data).then((r) => r.data),
  updatePreset: (id: string, data: any) =>
    api.patch(`/admin/presets/${id}`, data).then((r) => r.data),
  deletePreset: (id: string) => api.delete(`/admin/presets/${id}`).then((r) => r.data),
};
