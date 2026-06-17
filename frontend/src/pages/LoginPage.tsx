import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import api, { apiEndpoints, getSubdomain, setCurrentSubdomain } from '@/lib/api';
import { useAuthStore } from '@/stores/auth';
import { useTheme } from '@/providers/ThemeProvider';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [subdomain, setSubdomain] = useState(getSubdomain() || '');
  const [error, setError] = useState('');
  const navigate = useNavigate();
  const login = useAuthStore((s) => s.login);
  const { theme } = useTheme();

  const mutation = useMutation({
    mutationFn: async () => {
      if (!subdomain) throw new Error('Please enter your workspace subdomain');
      setCurrentSubdomain(subdomain);
      const res = await api.post(apiEndpoints.auth.login, { email, password });
      return res.data;
    },
    onSuccess: (data) => {
      login(data.accessToken, data.user);
      navigate('/app/dashboard');
    },
    onError: (err: any) => {
      setError(err.response?.data?.message || err.message || 'Login failed');
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    mutation.mutate();
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center py-12 px-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div
            className="w-16 h-16 rounded-2xl mx-auto mb-4 flex items-center justify-center text-white text-2xl font-bold"
            style={{ backgroundColor: theme?.colors?.primary || '#3b82f6' }}
          >
            S
          </div>
          <h1 className="text-2xl font-bold text-text-primary mb-2">Welcome back</h1>
          <p className="text-text-secondary">Sign in to your workspace</p>
        </div>

        <form onSubmit={handleSubmit} className="card space-y-5">
          <div>
            <label className="label">Workspace Subdomain</label>
            <div className="flex">
              <input
                type="text"
                value={subdomain}
                onChange={(e) => setSubdomain(e.target.value)}
                className="input rounded-r-none border-r-0"
                placeholder="your-company"
                required
              />
              <span className="px-4 py-2 bg-gray-50 border border-l-0 border-gray-300 rounded-r-lg text-text-secondary text-sm flex items-center">
                .saas.localhost
              </span>
            </div>
          </div>

          <div>
            <label className="label">Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="input"
              placeholder="owner@company.com"
              required
            />
          </div>

          <div>
            <label className="label">Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="input"
              placeholder="••••••••"
              required
              minLength={8}
            />
          </div>

          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-600 text-sm">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={mutation.isPending}
            className="btn-primary w-full disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {mutation.isPending ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <p className="text-center text-sm text-text-secondary mt-6">
          Don&apos;t have a workspace?{' '}
          <Link to="/register" className="text-primary hover:underline font-medium">
            Create one
          </Link>
        </p>
      </div>
    </div>
  );
}
