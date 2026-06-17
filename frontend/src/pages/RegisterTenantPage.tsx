import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import api, { apiEndpoints, setCurrentSubdomain } from '@/lib/api';
import { CheckCircle2, XCircle, Loader2 } from 'lucide-react';
import { useTheme } from '@/providers/ThemeProvider';

export default function RegisterTenantPage() {
  const navigate = useNavigate();
  const { theme } = useTheme();

  const [formData, setFormData] = useState({
    companyName: '',
    subdomain: '',
    contactEmail: '',
    ownerName: '',
    ownerEmail: '',
    ownerPassword: '',
  });
  const [subdomainStatus, setSubdomainStatus] = useState<'idle' | 'checking' | 'available' | 'taken'>('idle');
  const [error, setError] = useState('');

  const checkSubdomain = useMutation({
    mutationFn: async (sub: string) => {
      const res = await api.get(apiEndpoints.tenants.checkSubdomain(sub));
      return res.data.available;
    },
    onSuccess: (available) => {
      setSubdomainStatus(available ? 'available' : 'taken');
    },
  });

  const register = useMutation({
    mutationFn: async () => {
      const res = await api.post(apiEndpoints.tenants.register, formData);
      return res.data;
    },
    onSuccess: (data) => {
      setCurrentSubdomain(data.subdomain);
      setTimeout(() => {
        navigate('/login');
      }, 2000);
    },
    onError: (err: any) => {
      setError(err.response?.data?.message || err.message || 'Registration failed');
    },
  });

  const handleSubdomainChange = (value: string) => {
    const sanitized = value.toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 40);
    setFormData({ ...formData, subdomain: sanitized });
    setSubdomainStatus('idle');
    if (sanitized.length >= 3) {
      setTimeout(() => {
        checkSubdomain.mutate(sanitized);
        setSubdomainStatus('checking');
      }, 400);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (subdomainStatus !== 'available') return;
    register.mutate();
  };

  if (register.isSuccess) {
    return (
      <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center py-12 px-4">
        <div className="w-full max-w-md text-center">
          <div
            className="w-20 h-20 rounded-full mx-auto mb-6 flex items-center justify-center bg-green-100"
          >
            <CheckCircle2 size={40} className="text-green-600" />
          </div>
          <h1 className="text-2xl font-bold text-text-primary mb-2">Workspace Created!</h1>
          <p className="text-text-secondary mb-6">
            Your tenant is being provisioned. Redirecting to sign in...
          </p>
          <Link to="/login" className="btn-primary inline-block">
            Go to Sign In
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center py-12 px-4">
      <div className="w-full max-w-2xl">
        <div className="text-center mb-8">
          <div
            className="w-16 h-16 rounded-2xl mx-auto mb-4 flex items-center justify-center text-white text-2xl font-bold"
            style={{ backgroundColor: theme?.colors?.primary || '#3b82f6' }}
          >
            S
          </div>
          <h1 className="text-2xl font-bold text-text-primary mb-2">Create your workspace</h1>
          <p className="text-text-secondary">Start your 14-day free trial, no credit card required</p>
        </div>

        <form onSubmit={handleSubmit} className="card space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="md:col-span-2">
              <label className="label">Company Name</label>
              <input
                type="text"
                value={formData.companyName}
                onChange={(e) => setFormData({ ...formData, companyName: e.target.value })}
                className="input"
                placeholder="Acme Inc."
                required
                minLength={2}
              />
            </div>

            <div className="md:col-span-2">
              <label className="label">Workspace URL</label>
              <div className="flex">
                <div className="relative flex-1">
                  <input
                    type="text"
                    value={formData.subdomain}
                    onChange={(e) => handleSubdomainChange(e.target.value)}
                    className={`input rounded-r-none border-r-0 ${
                      subdomainStatus === 'taken'
                        ? 'border-red-300 focus:border-red-500 focus:ring-red-200'
                        : subdomainStatus === 'available'
                        ? 'border-green-300 focus:border-green-500 focus:ring-green-200'
                        : ''
                    }`}
                    placeholder="acme-inc"
                    required
                    minLength={3}
                  />
                  {subdomainStatus === 'checking' && (
                    <div className="absolute right-3 top-1/2 -translate-y-1/2">
                      <Loader2 size={18} className="animate-spin text-text-secondary" />
                    </div>
                  )}
                  {subdomainStatus === 'available' && (
                    <div className="absolute right-3 top-1/2 -translate-y-1/2">
                      <CheckCircle2 size={18} className="text-green-500" />
                    </div>
                  )}
                  {subdomainStatus === 'taken' && (
                    <div className="absolute right-3 top-1/2 -translate-y-1/2">
                      <XCircle size={18} className="text-red-500" />
                    </div>
                  )}
                </div>
                <span className="px-4 py-2 bg-gray-50 border border-l-0 border-gray-300 rounded-r-lg text-text-secondary text-sm flex items-center">
                  .saas.localhost
                </span>
              </div>
              {subdomainStatus === 'taken' && (
                <p className="text-xs text-red-500 mt-1">This subdomain is already taken</p>
              )}
              {subdomainStatus === 'available' && (
                <p className="text-xs text-green-600 mt-1">Subdomain is available!</p>
              )}
            </div>

            <div>
              <label className="label">Contact Email</label>
              <input
                type="email"
                value={formData.contactEmail}
                onChange={(e) => setFormData({ ...formData, contactEmail: e.target.value })}
                className="input"
                placeholder="admin@company.com"
                required
              />
            </div>

            <div>
              <label className="label">Account Owner Name</label>
              <input
                type="text"
                value={formData.ownerName}
                onChange={(e) => setFormData({ ...formData, ownerName: e.target.value })}
                className="input"
                placeholder="Jane Doe"
                required
                minLength={2}
              />
            </div>

            <div>
              <label className="label">Owner Email</label>
              <input
                type="email"
                value={formData.ownerEmail}
                onChange={(e) => setFormData({ ...formData, ownerEmail: e.target.value })}
                className="input"
                placeholder="jane@company.com"
                required
              />
            </div>

            <div>
              <label className="label">Owner Password</label>
              <input
                type="password"
                value={formData.ownerPassword}
                onChange={(e) => setFormData({ ...formData, ownerPassword: e.target.value })}
                className="input"
                placeholder="••••••••"
                required
                minLength={8}
              />
            </div>
          </div>

          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-600 text-sm">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={register.isPending || subdomainStatus !== 'available'}
            className="btn-primary w-full disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {register.isPending ? 'Creating Workspace...' : 'Create Workspace'}
          </button>
        </form>

        <p className="text-center text-sm text-text-secondary mt-6">
          Already have an account?{' '}
          <Link to="/login" className="text-primary hover:underline font-medium">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
