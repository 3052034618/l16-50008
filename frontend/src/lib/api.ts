import axios from 'axios';

const getApiBaseUrl = () => {
  const host = window.location.hostname;
  const protocol = window.location.protocol;
  return `${protocol}//${host}:3000`;
};

const api = axios.create({
  baseURL: '/api',
  timeout: 30000,
});

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('auth_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    const subdomain = getSubdomain();
    if (subdomain) {
      config.headers['X-Tenant-Subdomain'] = subdomain;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('auth_token');
      localStorage.removeItem('user');
      if (!window.location.pathname.includes('/login') &&
          !window.location.pathname.includes('/register') &&
          !window.location.pathname.includes('/invitation')) {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

export function getSubdomain(): string | null {
  const host = window.location.hostname;
  const baseDomain = import.meta.env.VITE_BASE_DOMAIN || 'saas.localhost';

  if (host.endsWith(`.${baseDomain}`)) {
    return host.replace(`.${baseDomain}`, '');
  }

  const stored = localStorage.getItem('current_subdomain');
  return stored || null;
}

export function setCurrentSubdomain(subdomain: string) {
  localStorage.setItem('current_subdomain', subdomain);
}

export const apiEndpoints = {
  tenants: {
    checkSubdomain: (subdomain: string) => `/tenants/check-subdomain/${subdomain}`,
    register: '/tenants/register',
    current: '/tenants/current',
    config: '/tenants/config',
    update: '/tenants/current',
    updateTier: '/tenants/billing-tier',
  },
  auth: {
    login: '/auth/login',
    register: '/auth/register',
    me: '/auth/me',
  },
  members: {
    list: '/members',
    updateRole: (userId: string) => `/members/${userId}/role`,
    remove: (userId: string) => `/members/${userId}`,
  },
  invitations: {
    list: '/invitations',
    create: '/invitations',
    revoke: (id: string) => `/invitations/${id}/revoke`,
    verify: (token: string) => `/invitations/verify/${token}`,
    accept: '/invitations/accept',
  },
  apiUsage: {
    current: '/api-usage/current',
    monthly: '/api-usage/monthly',
  },
  billing: {
    summary: '/billing/summary',
    invoices: '/billing/invoices',
    invoice: (id: string) => `/billing/invoices/${id}`,
    markPaid: (id: string) => `/billing/invoices/${id}/mark-paid`,
    generateCurrent: '/billing/invoices/generate-current',
  },
  theme: {
    get: '/theme',
    update: '/theme',
    css: '/theme/variables.css',
  },
  audit: {
    logs: '/audit/logs',
    stats: '/audit/stats',
  },
};

export default api;
