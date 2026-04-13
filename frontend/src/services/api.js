import axios from 'axios';

const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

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

// Handle 401 globally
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

// Auth
export const authAPI = {
  signup: (data) => api.post('/auth/signup', data),
  login: (data) => api.post('/auth/login', data),
  me: () => api.get('/auth/me'),
  updateProfile: (data) => api.put('/auth/update-profile', data),
};

// Interview
export const interviewAPI = {
  start: (data) => api.post('/interview/start', data),
  submitAnswer: (data) => api.post('/interview/submit-answer', data),
  complete: (id) => api.post(`/interview/complete/${id}`),
  getSessions: (params) => api.get('/interview/sessions', { params }),
  getSession: (id) => api.get(`/interview/session/${id}`),
  getAnalytics: () => api.get('/interview/analytics'),
  reportUrl: (id) => `${BASE_URL}/interview/report/${id}`,
};

// Questions
export const questionsAPI = {
  generate: (data) => api.post('/questions/generate', data),
  getBank: (params) => api.get('/questions/bank', { params }),
  getTopics: () => api.get('/questions/topics'),
};

// Resume
export const resumeAPI = {
  upload: (formData) => api.post('/resume/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }),
  generateQuestions: (data) => api.post('/resume/generate-questions', data),
};

// Coding
export const codingAPI = {
  run: (data) => api.post('/coding/run', data),
  getProblems: () => api.get('/coding/problems'),
};

// Admin
export const adminAPI = {
  getUsers: (params) => api.get('/admin/users', { params }),
  getAnalytics: () => api.get('/admin/analytics'),
  getQuestions: () => api.get('/admin/questions'),
  createQuestion: (data) => api.post('/admin/questions', data),
  deleteQuestion: (id) => api.delete(`/admin/questions/${id}`),
  updateUserRole: (id, role) => api.put(`/admin/users/${id}/role`, { role }),
};

export default api;
