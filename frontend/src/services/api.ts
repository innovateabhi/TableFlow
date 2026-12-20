import axios from 'axios';

export const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api/v1';

export const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
  },
  withCredentials: true,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('tableflow_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  const activeRestaurantId = localStorage.getItem('tableflow_active_restaurant_id');
  if (activeRestaurantId) {
    config.headers['X-Restaurant-ID'] = activeRestaurantId;
  }

  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Clear token only if on backoffice routes
      if (!window.location.pathname.startsWith('/q/') && !window.location.pathname.startsWith('/r/')) {
        localStorage.removeItem('tableflow_token');
      }
    }
    return Promise.reject(error);
  }
);

export default api;
