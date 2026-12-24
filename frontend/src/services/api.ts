import axios from 'axios';

export const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api/v1';

export const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
  },
  withCredentials: true,
  withXSRFToken: true,
});

export async function ensureCsrfCookie(): Promise<void> {
  const rootUrl = API_BASE_URL.replace(/\/api\/v1\/?$/, '');
  try {
    await axios.get(`${rootUrl}/sanctum/csrf-cookie`, { withCredentials: true });
  } catch {
    // Fallback gracefully if cross-origin cookie is blocked in local dev
  }
}

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('tableflow_token');
  if (token && token !== 'session') {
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
      const reqUrl = String(error.config?.url || '');
      const isPublicPath =
        window.location.pathname.startsWith('/q/') ||
        window.location.pathname.startsWith('/r/');
      const isAuthEndpoint =
        reqUrl.includes('/auth/login') || reqUrl.includes('/auth/logout');

      if (!isPublicPath && !isAuthEndpoint) {
        localStorage.removeItem('tableflow_token');
        localStorage.removeItem('tableflow_active_restaurant_id');
        window.dispatchEvent(new CustomEvent('tableflow:unauthorized'));
      }
    }
    return Promise.reject(error);
  }
);

export default api;
