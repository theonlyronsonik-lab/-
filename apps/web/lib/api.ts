import axios, { AxiosInstance, AxiosRequestConfig } from 'axios';

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000';

// ── Axios instance ─────────────────────────────────────────────
const api: AxiosInstance = axios.create({
  baseURL: `${API_URL}/api`,
  headers: { 'Content-Type': 'application/json' },
  timeout: 10000,
});

// ── Request interceptor — attach JWT ───────────────────────────
api.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('zoe_token');
    if (token && config.headers) {
      config.headers['Authorization'] = `Bearer ${token}`;
    }
  }
  return config;
});

// ── Response interceptor — handle 401 ─────────────────────────
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && typeof window !== 'undefined') {
      localStorage.removeItem('zoe_token');
      localStorage.removeItem('zoe_user');
      window.location.href = '/';
    }
    return Promise.reject(error as Error);
  }
);

// ── Auth ───────────────────────────────────────────────────────
export const authApi = {
  register: (data: { codeName: string; email: string; password: string; bio?: string }) =>
    api.post('/auth/register', data),
  login: (data: { email: string; password: string }) =>
    api.post('/auth/login', data),
  logout: () => api.post('/auth/logout'),
  me: () => api.get('/auth/me'),
};

// ── Users ──────────────────────────────────────────────────────
export const usersApi = {
  list: () => api.get('/users'),
  get: (id: string) => api.get(`/users/${id}`),
  updateProfile: (data: { bio?: string; avatarUrl?: string }) =>
    api.patch('/users/me', data),
};

// ── Communities ────────────────────────────────────────────────
export const communitiesApi = {
  list: () => api.get('/communities'),
  get: (id: string) => api.get(`/communities/${id}`),
  create: (data: {
    name: string;
    description?: string;
    headerImage?: string;
    entryQuestions?: string[];
  }) => api.post('/communities', data),
  join: (id: string) => api.post(`/communities/${id}/join`),
  approve: (id: string) => api.post(`/communities/${id}/approve`),
};

// ── Messages ───────────────────────────────────────────────────
export const messagesApi = {
  conversations: () => api.get('/messages/conversations'),
  getDM: (userId: string, params?: { limit?: number; before?: string }) =>
    api.get(`/messages/dm/${userId}`, { params }),
  getCommunity: (communityId: string, params?: { limit?: number; before?: string }) =>
    api.get(`/messages/community/${communityId}`, { params }),
  send: (data: {
    content?: string;
    mediaUrl?: string;
    mediaType?: string;
    recipientId?: string;
    communityId?: string;
  }) => api.post('/messages', data),
};

// ── Notes ──────────────────────────────────────────────────────
export const notesApi = {
  list: () => api.get('/notes'),
  create: (data: { content: string }) => api.post('/notes', data),
  delete: (id: string) => api.delete(`/notes/${id}`),
};

// ── Flares ─────────────────────────────────────────────────────
export const flaresApi = {
  list: () => api.get('/flares'),
  create: (data: {
    description: string;
    location?: string;
    latitude?: number;
    longitude?: number;
    maxGuests?: number;
    expiresInMinutes?: number;
  }) => api.post('/flares', data),
  delete: (id: string) => api.delete(`/flares/${id}`),
};

// ── Quests ─────────────────────────────────────────────────────
export const questsApi = {
  list: () => api.get('/quests'),
  complete: (id: string) => api.post(`/quests/${id}/complete`),
};

// ── Notifications ──────────────────────────────────────────────
export const notificationsApi = {
  list: (params?: { limit?: number }) => api.get('/notifications', { params }),
  readAll: () => api.post('/notifications/read-all'),
  read: (id: string) => api.patch(`/notifications/${id}/read`),
  subscribe: (subscription: { endpoint: string; p256dh: string; auth: string }) =>
    api.post('/notifications/subscribe', subscription),
};

// ── Admin ──────────────────────────────────────────────────────
export const adminApi = {
  pendingCommunities: () => api.get('/admin/communities/pending'),
  stats: () => api.get('/admin/stats'),
};

export default api;
