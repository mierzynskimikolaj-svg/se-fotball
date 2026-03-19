import axios from 'axios';

const api = axios.create({ baseURL: '/api' });

// Attach JWT token to admin requests
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('sf_token');
  if (token) config.headers['Authorization'] = `Bearer ${token}`;
  return config;
});

// Auto-logout on 401
api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401 && window.location.pathname.startsWith('/admin')) {
      localStorage.removeItem('sf_token');
      window.location.href = '/admin/logg-inn';
    }
    return Promise.reject(err);
  }
);

// ─── Public ──────────────────────────────────────────────────────────────────
export const getDistricts = () => api.get('/districts').then((r) => r.data);
export const getMatches = (params) => api.get('/matches', { params }).then((r) => r.data);
export const getBarsForMatch = (params) => api.get('/bars', { params }).then((r) => r.data);

// ─── Admin ───────────────────────────────────────────────────────────────────
export const adminLogin = (data) => api.post('/admin/login', data).then((r) => r.data);

// Bars
export const adminGetBars = () => api.get('/admin/bars').then((r) => r.data);
export const adminCreateBar = (data) => api.post('/admin/bars', data).then((r) => r.data);
export const adminUpdateBar = (id, data) => api.put(`/admin/bars/${id}`, data).then((r) => r.data);
export const adminDeleteBar = (id) => api.delete(`/admin/bars/${id}`).then((r) => r.data);

// Matches
export const adminGetMatches = () => api.get('/admin/matches').then((r) => r.data);
export const adminCreateMatch = (data) => api.post('/admin/matches', data).then((r) => r.data);
export const adminUpdateMatch = (id, data) => api.put(`/admin/matches/${id}`, data).then((r) => r.data);
export const adminDeleteMatch = (id) => api.delete(`/admin/matches/${id}`).then((r) => r.data);

// Bar-matches
export const adminGetBarMatches = () => api.get('/admin/bar-matches').then((r) => r.data);
export const adminCreateBarMatch = (data) => api.post('/admin/bar-matches', data).then((r) => r.data);
export const adminConfirmBarMatch = (id) => api.patch(`/admin/bar-matches/${id}/confirm`).then((r) => r.data);
export const adminDeleteBarMatch = (id) => api.delete(`/admin/bar-matches/${id}`).then((r) => r.data);

// Scraper
export const adminScrapeBar = (barId) => api.post(`/admin/scrape/${barId}`).then((r) => r.data);
