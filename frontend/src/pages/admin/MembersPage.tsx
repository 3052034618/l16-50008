import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api, { apiEndpoints } from '@/lib/api';
import { useAuthStore } from '@/stores/auth';
import { useTheme } from '@/providers/ThemeProvider';
import { Users, UserPlus, Shield, Trash2, Crown, ChevronDown } from 'lucide-react';

type Role = 'OWNER' | 'ADMIN' | 'MEMBER' | 'VIEWER';

interface Member {
  userId: string;
  role: Role;
  joinedAt: string;
  user: {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
    isActive: boolean;
    lastLoginAt: string;
  };
}

const roleLabels: Record<Role, { label: string; color: string; bg: string }> = {
  OWNER: { label: 'Owner', color: 'text-amber-700', bg: 'bg-amber-50 border-amber-200' },
  ADMIN: { label: 'Admin', color: 'text-purple-700', bg: 'bg-purple-50 border-purple-200' },
  MEMBER: { label: 'Member', color: 'text-blue-700', bg: 'bg-blue-50 border-blue-200' },
  VIEWER: { label: 'Viewer', color: 'text-gray-700', bg: 'bg-gray-50 border-gray-200' },
};

export default function MembersPage() {
  const queryClient = useQueryClient();
  const { user } = useAuthStore();
  const { theme } = useTheme();
  const [showRoleMenu, setShowRoleMenu] = useState<string | null>(null);

  const { data: members, isLoading } = useQuery<Member[]>({
    queryKey: ['members'],
    queryFn: async () => {
      const res = await api.get(apiEndpoints.members.list);
      return res.data;
    },
  });

  const updateRole = useMutation({
    mutationFn: async ({ userId, role }: { userId: string; role: Role }) => {
      const res = await api.put(apiEndpoints.members.updateRole(userId), { role });
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['members'] });
      setShowRoleMenu(null);
    },
  });

  const removeMember = useMutation({
    mutationFn: async (userId: string) => {
      const res = await api.delete(apiEndpoints.members.remove(userId));
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['members'] });
    },
  });

  const isOwner = user?.role === 'OWNER';
  const canManage = isOwner || user?.role === 'ADMIN';

  return (
    <div className="space-y-6 max-w-5xl">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-text-primary mb-1 flex items-center gap-3">
            <Users size={24} style={{ color: theme?.colors?.primary }} />
            Team Members
          </h1>
          <p className="text-text-secondary">
            {members?.length || 0} members in this workspace
          </p>
        </div>
        <a href="/admin/invitations" className="btn-primary flex items-center gap-2">
          <UserPlus size={18} />
          Invite Member
        </a>
      </div>

      <div className="card p-0 overflow-hidden">
        <table className="w-full">
          <thead>
            <tr className="border-b border-gray-100 bg-gray-50/50">
              <th className="text-left px-6 py-4 text-xs font-semibold text-text-secondary uppercase tracking-wider">
                Member
              </th>
              <th className="text-left px-6 py-4 text-xs font-semibold text-text-secondary uppercase tracking-wider">
                Role
              </th>
              <th className="text-left px-6 py-4 text-xs font-semibold text-text-secondary uppercase tracking-wider">
                Joined
              </th>
              <th className="text-left px-6 py-4 text-xs font-semibold text-text-secondary uppercase tracking-wider">
                Last Active
              </th>
              {canManage && (
                <th className="px-6 py-4"></th>
              )}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {members?.map((member) => {
              const isCurrentUser = member.userId === user?.id;
              const canEdit = canManage && !isCurrentUser && member.role !== 'OWNER';
              const canDelete = (isOwner && member.role !== 'OWNER') ||
                (user?.role === 'ADMIN' && !['OWNER', 'ADMIN'].includes(member.role));
              const role = roleLabels[member.role];

              return (
                <tr key={member.userId} className="hover:bg-gray-50/50">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div
                        className="w-10 h-10 rounded-full flex items-center justify-center text-white font-medium text-sm"
                        style={{ backgroundColor: theme?.colors?.primary || '#3b82f6' }}
                      >
                        {member.user?.firstName?.[0]}
                        {member.user?.lastName?.[0]}
                      </div>
                      <div>
                        <p className="font-medium text-text-primary">
                          {member.user?.firstName} {member.user?.lastName}
                          {isCurrentUser && (
                            <span className="text-xs text-text-secondary ml-2">(You)</span>
                          )}
                        </p>
                        <p className="text-sm text-text-secondary">{member.user?.email}</p>
                      </div>
                      {member.role === 'OWNER' && (
                        <Crown size={16} className="text-amber-500" />
                      )}
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="relative">
                      <button
                        disabled={!canEdit}
                        onClick={() => setShowRoleMenu(showRoleMenu === member.userId ? null : member.userId)}
                        className={`inline-flex items-center gap-1 px-3 py-1 rounded-lg border text-xs font-medium transition-colors ${role.bg} ${role.color} ${canEdit ? 'cursor-pointer hover:shadow-sm' : 'cursor-default'}`}
                      >
                        <Shield size={12} />
                        {role.label}
                        {canEdit && <ChevronDown size={12} />}
                      </button>

                      {showRoleMenu === member.userId && (
                        <div className="absolute z-10 mt-1 min-w-[140px] bg-white border border-gray-200 rounded-lg shadow-lg py-1">
                          {(['ADMIN', 'MEMBER', 'VIEWER'] as Role[]).map((r) => (
                            <button
                              key={r}
                              onClick={() => updateRole.mutate({ userId: member.userId, role: r })}
                              className={`w-full px-4 py-2 text-left text-sm hover:bg-gray-50 ${
                                member.role === r ? 'text-primary font-medium' : 'text-text-primary'
                              }`}
                            >
                              {roleLabels[r].label}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </td>
                  <td className="px-6 py-4 text-sm text-text-secondary">
                    {new Date(member.joinedAt).toLocaleDateString()}
                  </td>
                  <td className="px-6 py-4 text-sm text-text-secondary">
                    {member.user?.lastLoginAt
                      ? new Date(member.user.lastLoginAt).toLocaleDateString()
                      : 'Never'}
                  </td>
                  {canManage && (
                    <td className="px-6 py-4">
                      {canDelete && (
                        <button
                          onClick={() => {
                            if (confirm('Remove this member from the workspace?')) {
                              removeMember.mutate(member.userId);
                            }
                          }}
                          className="p-2 text-text-secondary hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                          title="Remove member"
                        >
                          <Trash2 size={16} />
                        </button>
                      )}
                    </td>
                  )}
                </tr>
              );
            })}
            {isLoading && (
              <tr>
                <td colSpan={5} className="px-6 py-8 text-center text-text-secondary">
                  Loading members...
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
