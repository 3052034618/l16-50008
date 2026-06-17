import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api, { apiEndpoints } from '@/lib/api';
import { useTheme } from '@/providers/ThemeProvider';
import { Mail, UserPlus, Clock, CheckCircle, XCircle, Send, X, Copy } from 'lucide-react';
import type { Role, InvitationStatus } from '@prisma/client';

interface Invitation {
  id: string;
  email: string;
  role: Role;
  token: string;
  status: InvitationStatus;
  invitedBy: string;
  expiresAt: string;
  createdAt: string;
}

export default function InvitationsPage() {
  const queryClient = useQueryClient();
  const { theme } = useTheme();
  const [showModal, setShowModal] = useState(false);
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<Role>('MEMBER');

  const { data: invitations, isLoading } = useQuery<Invitation[]>({
    queryKey: ['invitations'],
    queryFn: async () => {
      const res = await api.get(apiEndpoints.invitations.list);
      return res.data;
    },
  });

  const createInvitation = useMutation({
    mutationFn: async () => {
      const res = await api.post(apiEndpoints.invitations.create, { email, role });
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['invitations'] });
      setShowModal(false);
      setEmail('');
      setRole('MEMBER');
    },
  });

  const revokeInvitation = useMutation({
    mutationFn: async (id: string) => {
      const res = await api.put(apiEndpoints.invitations.revoke(id));
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['invitations'] });
    },
  });

  const copyInviteLink = (token: string) => {
    const link = `${window.location.origin}/invitation/${token}`;
    navigator.clipboard.writeText(link);
  };

  const pendingInvitations = invitations?.filter((i) => i.status === 'PENDING') || [];
  const otherInvitations = invitations?.filter((i) => i.status !== 'PENDING') || [];

  const statusConfig: Record<InvitationStatus, { label: string; icon: any; color: string; bg: string }> = {
    PENDING: { label: 'Pending', icon: Clock, color: 'text-amber-600', bg: 'bg-amber-50' },
    ACCEPTED: { label: 'Accepted', icon: CheckCircle, color: 'text-green-600', bg: 'bg-green-50' },
    EXPIRED: { label: 'Expired', icon: XCircle, color: 'text-gray-600', bg: 'bg-gray-50' },
    REVOKED: { label: 'Revoked', icon: XCircle, color: 'text-red-600', bg: 'bg-red-50' },
  };

  return (
    <div className="space-y-6 max-w-5xl">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-text-primary mb-1 flex items-center gap-3">
            <Mail size={24} style={{ color: theme?.colors?.primary }} />
            Invitations
          </h1>
          <p className="text-text-secondary">
            {pendingInvitations.length} pending invitation{pendingInvitations.length !== 1 ? 's' : ''}
          </p>
        </div>
        <button onClick={() => setShowModal(true)} className="btn-primary flex items-center gap-2">
          <UserPlus size={18} />
          Send Invite
        </button>
      </div>

      {pendingInvitations.length > 0 && (
        <div>
          <h2 className="text-sm font-semibold text-text-secondary uppercase tracking-wider mb-3">
            Pending
          </h2>
          <div className="space-y-3">
            {pendingInvitations.map((inv) => {
              const config = statusConfig[inv.status];
              const Icon = config.icon;
              return (
                <div key={inv.id} className="card flex items-center justify-between">
                  <div className="flex items-center gap-4 flex-1">
                    <div className={`w-10 h-10 rounded-xl ${config.bg} flex items-center justify-center`}>
                      <Mail size={18} className={config.color} />
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <p className="font-medium text-text-primary">{inv.email}</p>
                        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium ${config.bg} ${config.color}`}>
                          <Icon size={12} />
                          {config.label}
                        </span>
                      </div>
                      <p className="text-sm text-text-secondary">
                        Invited as <span className="font-medium">{inv.role.toLowerCase()}</span>
                        {' • '}
                        Expires {new Date(inv.expiresAt).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => copyInviteLink(inv.token)}
                      className="p-2 text-text-secondary hover:text-primary hover:bg-primary/5 rounded-lg transition-colors"
                      title="Copy invite link"
                    >
                      <Copy size={16} />
                    </button>
                    <button
                      onClick={() => {
                        if (confirm('Revoke this invitation?')) {
                          revokeInvitation.mutate(inv.id);
                        }
                      }}
                      className="p-2 text-text-secondary hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                      title="Revoke invitation"
                    >
                      <XCircle size={16} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {otherInvitations.length > 0 && (
        <div>
          <h2 className="text-sm font-semibold text-text-secondary uppercase tracking-wider mb-3">
            History
          </h2>
          <div className="card p-0 overflow-hidden">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-100 bg-gray-50/50">
                  <th className="text-left px-6 py-3 text-xs font-semibold text-text-secondary uppercase">
                    Email
                  </th>
                  <th className="text-left px-6 py-3 text-xs font-semibold text-text-secondary uppercase">
                    Role
                  </th>
                  <th className="text-left px-6 py-3 text-xs font-semibold text-text-secondary uppercase">
                    Status
                  </th>
                  <th className="text-left px-6 py-3 text-xs font-semibold text-text-secondary uppercase">
                    Sent
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {otherInvitations.map((inv) => {
                  const config = statusConfig[inv.status];
                  const Icon = config.icon;
                  return (
                    <tr key={inv.id} className="hover:bg-gray-50/50">
                      <td className="px-6 py-3 text-sm text-text-primary">{inv.email}</td>
                      <td className="px-6 py-3 text-sm text-text-secondary">{inv.role.toLowerCase()}</td>
                      <td className="px-6 py-3">
                        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium ${config.bg} ${config.color}`}>
                          <Icon size={12} />
                          {config.label}
                        </span>
                      </td>
                      <td className="px-6 py-3 text-sm text-text-secondary">
                        {new Date(inv.createdAt).toLocaleDateString()}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {isLoading && (
        <div className="card text-center text-text-secondary py-8">
          Loading invitations...
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md">
            <div className="flex items-center justify-between p-6 border-b border-gray-100">
              <h2 className="text-lg font-semibold text-text-primary flex items-center gap-2">
                <Send size={20} style={{ color: theme?.colors?.primary }} />
                Invite Team Member
              </h2>
              <button
                onClick={() => setShowModal(false)}
                className="p-2 hover:bg-gray-100 rounded-lg transition-colors text-text-secondary"
              >
                <X size={18} />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                createInvitation.mutate();
              }}
              className="p-6 space-y-5"
            >
              <div>
                <label className="label">Email Address</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="input"
                  placeholder="teammate@company.com"
                  required
                />
              </div>

              <div>
                <label className="label">Role</label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value as Role)}
                  className="input"
                >
                  <option value="VIEWER">Viewer - Read only access</option>
                  <option value="MEMBER">Member - Standard access</option>
                  <option value="ADMIN">Admin - Full workspace access</option>
                </select>
              </div>

              {createInvitation.error && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-600 text-sm">
                  {(createInvitation.error as any).response?.data?.message || 'Failed to send invitation'}
                </div>
              )}

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="btn-secondary flex-1"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createInvitation.isPending}
                  className="btn-primary flex-1 disabled:opacity-50"
                >
                  {createInvitation.isPending ? 'Sending...' : 'Send Invite'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
