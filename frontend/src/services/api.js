import axios from 'axios';

// ── API Base URL ───────────────────────────────────────────────────────────
// The backend Flask app serves everything under /api/* — so we set
// baseURL to <backend-origin>/api and then each call just uses the path
// relative to that, e.g. /auth/signup → https://.../api/auth/signup
//
// Override with VITE_API_URL env var if you need a custom backend URL.
// In Vercel → Project Settings → Environment Variables, set VITE_API_URL
// to point to your backend Vercel deployment (no trailing slash, no /api).
const BACKEND_ORIGIN =
  import.meta.env.VITE_API_URL ||
  'https://interview-bot-cse-p542-git-main-adithya-chowdarys-projects.vercel.app';

const BASE_URL = `${BACKEND_ORIGIN}/api`;

const api = axios.create({
  baseURL: BASE_URL,
  timeout: 30000,
  headers: { 'Content-Type': 'application/json' },
});

// Attach JWT token to every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Handle 401 globally — clear session and send to login
api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(err);
  }
);

// ── Auth ── /api/auth/* ────────────────────────────────────────────────────
export const authAPI = {
  signup:        (data) => api.post('/auth/signup', data),
  login:         (data) => api.post('/auth/login', data),
  me:            ()     => api.get('/auth/me'),
  updateProfile: (data) => api.put('/auth/update-profile', data),
};

// ── Interview ── /api/interview/* ─────────────────────────────────────────
export const interviewAPI = {
  start:        (data) => api.post('/interview/start', data),
  submitAnswer: (data) => api.post('/interview/submit-answer', data),
  complete:     (id)   => api.post(`/interview/complete/${id}`),
  getSessions:  (params) => api.get('/interview/sessions', { params }),
  getSession:   (id)   => api.get(`/interview/session/${id}`),
  getAnalytics: ()     => api.get('/interview/analytics'),
  reportUrl:    (id)   => `${BACKEND_ORIGIN}/api/interview/report/${id}`,
};

// ── Questions ── /api/questions/* ─────────────────────────────────────────
export const questionsAPI = {
  generate: (data)   => api.post('/questions/generate', data),
  getBank:  (params) => api.get('/questions/bank', { params }),
  getTopics: ()      => api.get('/questions/topics'),
};

// ── Resume ── /api/resume/* ───────────────────────────────────────────────
export const resumeAPI = {
  upload: (formData) => api.post('/resume/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  }),
  generateQuestions: (data) => api.post('/resume/generate-questions', data),
};

// ── Coding ── /api/coding/* ───────────────────────────────────────────────
export const codingAPI = {
  run:        (data) => api.post('/coding/run', data),
  getProblems: ()    => api.get('/coding/problems'),
};

// ── Admin ── /api/admin/* ─────────────────────────────────────────────────
export const adminAPI = {
  getUsers:       (params) => api.get('/admin/users', { params }),
  getAnalytics:   ()       => api.get('/admin/analytics'),
  getQuestions:   ()       => api.get('/admin/questions'),
  createQuestion: (data)   => api.post('/admin/questions', data),
  deleteQuestion: (id)     => api.delete(`/admin/questions/${id}`),
  updateUserRole: (id, role) => api.put(`/admin/users/${id}/role`, { role }),
};

export default api;
