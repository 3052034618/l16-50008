import { useQuery } from '@tanstack/react-query';
import api, { apiEndpoints } from '@/lib/api';
import { useAuthStore } from '@/stores/auth';
import { useTheme } from '@/providers/ThemeProvider';
import { LayoutDashboard, FolderKanban, Users, Activity, CreditCard } from 'lucide-react';

export default function DashboardPage() {
  const { user, tenant } = useAuthStore();
  const { theme } = useTheme();

  const { data: usage } = useQuery({
    queryKey: ['apiUsage'],
    queryFn: async () => {
      const res = await api.get(apiEndpoints.apiUsage.current);
      return res.data;
    },
  });

  const stats = [
    {
      label: 'Total Projects',
      value: '12',
      icon: FolderKanban,
      color: theme?.colors?.primary || '#3b82f6',
    },
    {
      label: 'Team Members',
      value: tenant?.name ? '5' : '1',
      icon: Users,
      color: theme?.colors?.secondary || '#6366f1',
    },
    {
      label: 'API Calls (MTD)',
      value: usage?.totalCalls?.toLocaleString() || '0',
      icon: Activity,
      color: '#10b981',
    },
    {
      label: 'Monthly Spend',
      value: usage?.billing?.projectedCost
        ? `$${usage.billing.projectedCost.toFixed(2)}`
        : '$0.00',
      icon: CreditCard,
      color: '#f59e0b',
    },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-text-primary mb-2">
          Welcome back, {user?.firstName}!
        </h1>
        <p className="text-text-secondary">
          Here&apos;s what&apos;s happening with your workspace today.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <div key={stat.label} className="card">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm text-text-secondary mb-1">{stat.label}</p>
                  <p className="text-2xl font-bold text-text-primary">{stat.value}</p>
                </div>
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center text-white"
                  style={{ backgroundColor: stat.color }}
                >
                  <Icon size={20} />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {usage && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="card">
            <h3 className="font-semibold text-text-primary mb-4 flex items-center gap-2">
              <Activity size={18} style={{ color: theme?.colors?.primary }} />
              API Usage
            </h3>
            <div className="space-y-4">
              <div>
                <div className="flex justify-between text-sm mb-2">
                  <span className="text-text-secondary">Monthly Quota</span>
                  <span className="font-medium text-text-primary">
                    {usage.totalCalls?.toLocaleString()} /{' '}
                    {usage.billing?.freeLimit?.toLocaleString()}
                  </span>
                </div>
                <div className="h-3 bg-gray-100 rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all"
                    style={{
                      width: `${Math.min(100, usage.billing?.usagePercent || 0)}%`,
                      backgroundColor:
                        (usage.billing?.usagePercent || 0) > 90
                          ? '#ef4444'
                          : (usage.billing?.usagePercent || 0) > 70
                          ? '#f59e0b'
                          : theme?.colors?.primary || '#3b82f6',
                    }}
                  />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-4 pt-4 border-t border-gray-100">
                <div>
                  <p className="text-xs text-text-secondary">Used</p>
                  <p className="font-semibold text-text-primary">
                    {usage.billing?.freeCallsUsed?.toLocaleString()}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-text-secondary">Remaining</p>
                  <p className="font-semibold text-green-600">
                    {usage.billing?.remainingFree?.toLocaleString()}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-text-secondary">Overage</p>
                  <p className="font-semibold text-amber-600">
                    {usage.billing?.overageCalls?.toLocaleString()}
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="card">
            <h3 className="font-semibold text-text-primary mb-4">Quick Actions</h3>
            <div className="grid grid-cols-2 gap-3">
              <a
                href="/app/projects"
                className="p-4 rounded-xl border border-gray-200 hover:border-primary/30 hover:bg-primary/5 transition-all group"
              >
                <FolderKanban
                  size={24}
                  className="mb-2 text-text-secondary group-hover:text-primary"
                />
                <p className="font-medium text-text-primary text-sm">View Projects</p>
              </a>
              <a
                href="/admin/members"
                className="p-4 rounded-xl border border-gray-200 hover:border-primary/30 hover:bg-primary/5 transition-all group"
              >
                <Users
                  size={24}
                  className="mb-2 text-text-secondary group-hover:text-primary"
                />
                <p className="font-medium text-text-primary text-sm">Manage Team</p>
              </a>
              <a
                href="/admin/api-usage"
                className="p-4 rounded-xl border border-gray-200 hover:border-primary/30 hover:bg-primary/5 transition-all group"
              >
                <Activity
                  size={24}
                  className="mb-2 text-text-secondary group-hover:text-primary"
                />
                <p className="font-medium text-text-primary text-sm">View Analytics</p>
              </a>
              <a
                href="/admin/billing"
                className="p-4 rounded-xl border border-gray-200 hover:border-primary/30 hover:bg-primary/5 transition-all group"
              >
                <CreditCard
                  size={24}
                  className="mb-2 text-text-secondary group-hover:text-primary"
                />
                <p className="font-medium text-text-primary text-sm">Billing</p>
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
