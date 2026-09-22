import axios from 'axios';

const trimTrailingSlash = url => (typeof url === 'string' ? url.replace(/\/$/, '') : url);

const resolveBaseURL = () => {
  const explicit = import.meta.env.VITE_API_URL;
  if (explicit) {
    return trimTrailingSlash(explicit);
  }

  // Default to deployed backend when no env var is provided.
  const hosted = 'https://nitbackend.vercel.app/api';
  //  const hosted = 'http://localhost:3000/api';
  // In dev, we still use hosted unless a VITE_API_URL overrides.
  if (import.meta.env.DEV) {
    return hosted;
  }

  // In prod/preview, hosted is the fallback.
  return hosted;
};

const baseURL = resolveBaseURL();

const api = axios.create({
  baseURL,
  timeout: Number(import.meta.env.VITE_API_TIMEOUT || 10000),
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
  validateStatus: status => status >= 200 && status < 300,
});

api.interceptors.request.use(
  config => {
    if (typeof window !== 'undefined') {
      const token = localStorage.getItem('token');
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    }
    return config;
  },
  error => Promise.reject(error)
);

api.interceptors.response.use(
  response => response,
  error => {
    // Route changes and React effect cleanup intentionally abort requests.
    if (axios.isCancel(error)) return Promise.reject(error);

    if (error.code === 'ECONNABORTED') {
      console.error('API timeout:', error.message);
    }

    if (!error.response) {
      console.error('Network/CORS issue while reaching API:', error.message);
    }

    if (error.response?.status === 401 && typeof window !== 'undefined') {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.dispatchEvent(new Event('auth-change'));
    }

    return Promise.reject(error);
  }
);

export const checkHealth = () => api.get('/health');
export const sendChatMessage = payload => api.post('/chat', payload);

export default api;
