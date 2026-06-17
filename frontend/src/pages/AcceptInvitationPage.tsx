import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useQuery, useMutation } from '@tanstack/react-query';
import api, { apiEndpoints, setCurrentSubdomain } from '@/lib/api';
import { useTheme } from '@/providers/ThemeProvider';
import { CheckCircle2, AlertCircle } from 'lucide-react';

export default function AcceptInvitationPage() {
  const { token = '' } = useParams();
  const navigate = useNavigate();
  const { theme } = useTheme();

  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    password: '',
  });
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');

  const { data: invitation, isLoading, error: verifyError } = useQuery({
    queryKey: ['invitation', token],
    queryFn: async () => {
      const res = await api.get(apiEndpoints.invitations.verify(token));
      return res.data;
    },
    enabled: !!token,
    retry: false,
  });

  const accept = useMutation({
    mutationFn: async () => {
      const res = await api.post(apiEndpoints.invitations.accept, {
        token,
        ...formData,
      });
      return res.data;
    },
    onSuccess: (data) => {
      setCurrentSubdomain(invitation?.tenantSubdomain);
      setSuccess(true);
      setTimeout(() => {
        navigate('/login');
      }, 3000);
    },
    onError: (err: any) => {
      setError(err.response?.data?.message || err.message || 'Failed to accept invitation');
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    accept.mutate();
  };

  if (isLoading) {
    return (
      <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center">
        <p className="text-text-secondary">Verifying invitation...</p>
      </div>
    );
  }

  if (verifyError) {
    return (
      <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center py-12 px-4">
        <div className="w-full max-w-md text-center">
          <div className="w-20 h-20 rounded-full mx-auto mb-6 flex items-center justify-center bg-red-100">
            <AlertCircle size={40} className="text-red-600" />
          </div>
          <h1 className="text-2xl font-bold text-text-primary mb-2">Invalid Invitation</h1>
          <p className="text-text-secondary mb-6">
            This invitation link may have expired or been revoked.
          </p>
          <Link to="/login" className="btn-primary inline-block">
            Go to Sign In
          </Link>
        </div>
      </div>
    );
  }

  if (success) {
    return (
      <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center py-12 px-4">
        <div className="w-full max-w-md text-center">
          <div className="w-20 h-20 rounded-full mx-auto mb-6 flex items-center justify-center bg-green-100">
            <CheckCircle2 size={40} className="text-green-600" />
          </div>
          <h1 className="text-2xl font-bold text-text-primary mb-2">Welcome Aboard!</h1>
          <p className="text-text-secondary mb-6">
            Your account has been created. Redirecting to sign in...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center py-12 px-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div
            className="w-16 h-16 rounded-2xl mx-auto mb-4 flex items-center justify-center text-white text-2xl font-bold"
            style={{ backgroundColor: theme?.colors?.primary || '#3b82f6' }}
          >
            {invitation?.tenantName?.[0] || 'S'}
          </div>
          <h1 className="text-2xl font-bold text-text-primary mb-2">Join {invitation?.tenantName}</h1>
          <p className="text-text-secondary">
            You&apos;ve been invited as{' '}
            <span className="font-medium text-text-primary">
              {invitation?.role?.toLowerCase()}
            </span>
          </p>
          <p className="text-sm text-text-secondary mt-2">
            We&apos;ll create your account with: <strong>{invitation?.email}</strong>
          </p>
        </div>

        <form onSubmit={handleSubmit} className="card space-y-5">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">First Name</label>
              <input
                type="text"
                value={formData.firstName}
                onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                className="input"
                required
                minLength={1}
              />
            </div>
            <div>
              <label className="label">Last Name</label>
              <input
                type="text"
                value={formData.lastName}
                onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                className="input"
                required
              />
            </div>
          </div>

          <div>
            <label className="label">Create Password</label>
            <input
              type="password"
              value={formData.password}
              onChange={(e) => setFormData({ ...formData, password: e.target.value })}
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
            disabled={accept.isPending}
            className="btn-primary w-full disabled:opacity-50"
          >
            {accept.isPending ? 'Creating Account...' : 'Accept Invitation'}
          </button>
        </form>
      </div>
    </div>
  );
}
