import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import api, { apiEndpoints } from '@/lib/api';
import { useTheme } from '@/providers/ThemeProvider';
import { Shield, Search, ChevronLeft, ChevronRight, Filter, User } from 'lucide-react';

interface AuditLog {
  id: string;
  userId: string | null;
  userEmail: string | null;
  action: string;
  entityType: string;
  entityId: string | null;
  metadata: Record<string, any> | null;
  ipAddress: string | null;
  timestamp: string;
}

interface AuditStats {
  total: number;
  byAction: { action: string; count: number }[];
  byUser: { userId: string | null; userEmail: string | null; count: number }[];
  byDate: Record<string, number>;
}

const actionIcons: Record<string, string> = {
  USER_LOGIN: '🔐',
  USER_REGISTERED: '👤',
  TENANT_CREATED: '🏢',
  TENANT_UPDATED: '⚙️',
  BILLING_TIER_UPDATED: '💳',
  MEMBER_ROLE_UPDATED: '🛡️',
  MEMBER_REMOVED: '❌',
  INVITATION_CREATED: '✉️',
  INVITATION_REVOKED: '📭',
  THEME_UPDATED: '🎨',
};

export default function AuditLogsPage() {
  const { theme } = useTheme();
  const [page, setPage] = useState(1);
  const [actionFilter, setActionFilter] = useState('');
  const [search, setSearch] = useState('');
  const pageSize = 20;

  const { data: logsData, isLoading } = useQuery({
    queryKey: ['auditLogs', page, actionFilter, search],
    queryFn: async () => {
      const params = new URLSearchParams({
        page: String(page),
        pageSize: String(pageSize),
        ...(actionFilter && { action: actionFilter }),
      });
      const res = await api.get(`${apiEndpoints.audit.logs}?${params}`);
      return res.data;
    },
  });

  const { data: stats } = useQuery<AuditStats>({
    queryKey: ['auditStats'],
    queryFn: async () => {
      const res = await api.get(apiEndpoints.audit.stats);
      return res.data;
    },
  });

  const logs: AuditLog[] = logsData?.logs || [];
  const pagination = logsData?.pagination;

  const filteredLogs = search
    ? logs.filter(
        (log) =>
          log.action.toLowerCase().includes(search.toLowerCase()) ||
          log.userEmail?.toLowerCase().includes(search.toLowerCase()) ||
          log.entityType.toLowerCase().includes(search.toLowerCase())
      )
    : logs;

  const topActions = stats?.byAction?.slice(0, 5) || [];
  const topUsers = stats?.byUser?.slice(0, 5) || [];

  return (
    <div className="space-y-8 max-w-7xl">
      <div>
        <h1 className="text-2xl font-bold text-text-primary mb-1 flex items-center gap-3">
          <Shield size={24} style={{ color: theme?.colors?.primary }} />
          Audit Logs
        </h1>
        <p className="text-text-secondary">
          Complete activity trail for security, compliance, and debugging
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="card">
          <p className="text-sm text-text-secondary mb-1">Total Events (30d)</p>
          <p className="text-2xl font-bold text-text-primary">
            {stats?.total?.toLocaleString() || '0'}
          </p>
        </div>
        <div className="card md:col-span-2">
          <p className="text-sm text-text-secondary mb-3">Top Actions</p>
          <div className="space-y-2">
            {topActions.map((a) => (
              <div key={a.action} className="flex items-center gap-3">
                <span className="text-lg">{actionIcons[a.action] || '📋'}</span>
                <span className="text-sm text-text-primary flex-1 truncate max-w-[180px]">
                  {a.action.replace(/_/g, ' ')}
                </span>
                <div className="flex-1 h-2 bg-gray-100 rounded-full overflow-hidden min-w-[60px]">
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${(a.count / (topActions[0]?.count || 1)) * 100}%`,
                      backgroundColor: theme?.colors?.primary || '#3b82f6',
                    }}
                  />
                </div>
                <span className="text-sm font-medium text-text-primary w-10 text-right">
                  {a.count}
                </span>
              </div>
            ))}
          </div>
        </div>
        <div className="card">
          <p className="text-sm text-text-secondary mb-3">Top Users</p>
          <div className="space-y-2">
            {topUsers.map((u) => (
              <div key={u.userId || 'system'} className="flex items-center gap-2">
                <div
                  className="w-7 h-7 rounded-full flex items-center justify-center text-white text-xs font-medium"
                  style={{ backgroundColor: theme?.colors?.secondary || '#6366f1' }}
                >
                  {u.userEmail?.[0]?.toUpperCase() || <User size={12} />}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-medium text-text-primary truncate">
                    {u.userEmail || 'System'}
                  </p>
                  <p className="text-xs text-text-secondary">{u.count} actions</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="card">
        <div className="flex flex-col sm:flex-row sm:items-center gap-4 mb-6">
          <div className="relative flex-1 max-w-md">
            <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by action, user, entity..."
              className="input pl-10"
            />
          </div>

          <div className="flex items-center gap-2">
            <Filter size={16} className="text-text-secondary" />
            <select
              value={actionFilter}
              onChange={(e) => {
                setActionFilter(e.target.value);
                setPage(1);
              }}
              className="input max-w-[200px]"
            >
              <option value="">All Actions</option>
              {topActions.map((a) => (
                <option key={a.action} value={a.action}>
                  {a.action.replace(/_/g, ' ')}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-100">
                <th className="text-left px-4 py-3 text-xs font-semibold text-text-secondary uppercase">
                  Timestamp
                </th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-text-secondary uppercase">
                  Action
                </th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-text-secondary uppercase">
                  User
                </th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-text-secondary uppercase">
                  Entity
                </th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-text-secondary uppercase">
                  IP Address
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filteredLogs.map((log) => (
                <tr key={log.id} className="hover:bg-gray-50/50">
                  <td className="px-4 py-3 text-sm text-text-secondary whitespace-nowrap">
                    {new Date(log.timestamp).toLocaleString()}
                  </td>
                  <td className="px-4 py-3">
                    <span className="inline-flex items-center gap-2">
                      <span className="text-base">{actionIcons[log.action] || '📋'}</span>
                      <code className="text-xs bg-gray-100 px-2 py-0.5 rounded text-text-primary">
                        {log.action}
                      </code>
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    {log.userEmail ? (
                      <div className="flex items-center gap-2">
                        <div
                          className="w-7 h-7 rounded-full flex items-center justify-center text-white text-xs font-medium"
                          style={{ backgroundColor: theme?.colors?.primary || '#3b82f6' }}
                        >
                          {log.userEmail[0]?.toUpperCase()}
                        </div>
                        <span className="text-sm text-text-primary max-w-[180px] truncate">
                          {log.userEmail}
                        </span>
                      </div>
                    ) : (
                      <span className="text-sm text-text-secondary italic">System</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <div className="text-sm">
                      <span className="text-text-secondary">{log.entityType}</span>
                      {log.entityId && (
                        <code className="text-xs text-text-primary ml-2 font-mono opacity-75">
                          #{log.entityId.slice(0, 8)}...
                        </code>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-sm text-text-secondary font-mono">
                    {log.ipAddress || '-'}
                  </td>
                </tr>
              ))}
              {isLoading && (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-text-secondary">
                    Loading audit logs...
                  </td>
                </tr>
              )}
              {!isLoading && filteredLogs.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-4 py-12 text-center text-text-secondary">
                    <Shield size={32} className="mx-auto mb-3 opacity-50" />
                    No audit events found
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {pagination && pagination.totalPages > 1 && (
          <div className="flex items-center justify-between mt-6 pt-4 border-t border-gray-100">
            <p className="text-sm text-text-secondary">
              Showing {(page - 1) * pageSize + 1} -{' '}
              {Math.min(page * pageSize, pagination.total)} of {pagination.total} events
            </p>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
                className="p-2 rounded-lg hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                <ChevronLeft size={18} />
              </button>
              <span className="text-sm font-medium text-text-primary px-3">
                Page {page} of {pagination.totalPages}
              </span>
              <button
                onClick={() => setPage((p) => Math.min(pagination.totalPages, p + 1))}
                disabled={page === pagination.totalPages}
                className="p-2 rounded-lg hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                <ChevronRight size={18} />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
