import { create } from 'zustand';

export type Role = 'OWNER' | 'ADMIN' | 'MEMBER' | 'VIEWER';

export interface User {
  id: string;
  email: string;
  firstName?: string;
  lastName?: string;
  role: Role;
  avatarUrl?: string;
}

export interface TenantConfig {
  id: string;
  name: string;
  subdomain: string;
  customDomain?: string;
  primaryColor: string;
  secondaryColor: string;
  logoUrl?: string;
  companyName?: string;
}

interface AuthState {
  user: User | null;
  tenant: TenantConfig | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  setUser: (user: User) => void;
  setTenant: (tenant: TenantConfig) => void;
  setToken: (token: string) => void;
  login: (token: string, user: User) => void;
  logout: () => void;
  setLoading: (loading: boolean) => void;
}

const getInitialToken = () => localStorage.getItem('auth_token');
const getInitialUser = (): User | null => {
  const stored = localStorage.getItem('user');
  return stored ? JSON.parse(stored) : null;
};

export const useAuthStore = create<AuthState>((set) => ({
  user: getInitialUser(),
  tenant: null,
  token: getInitialToken(),
  isAuthenticated: !!getInitialToken(),
  isLoading: true,
  setUser: (user) => {
    localStorage.setItem('user', JSON.stringify(user));
    set({ user });
  },
  setTenant: (tenant) => set({ tenant }),
  setToken: (token) => {
    localStorage.setItem('auth_token', token);
    set({ token, isAuthenticated: !!token });
  },
  login: (token, user) => {
    localStorage.setItem('auth_token', token);
    localStorage.setItem('user', JSON.stringify(user));
    set({ token, user, isAuthenticated: true });
  },
  logout: () => {
    localStorage.removeItem('auth_token');
    localStorage.removeItem('user');
    set({ token: null, user: null, isAuthenticated: false, tenant: null });
  },
  setLoading: (loading) => set({ isLoading: loading }),
}));
