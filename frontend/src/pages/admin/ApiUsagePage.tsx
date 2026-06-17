import { useQuery } from '@tanstack/react-query';
import api, { apiEndpoints } from '@/lib/api';
import { useTheme } from '@/providers/ThemeProvider';
import { Activity, TrendingUp, AlertTriangle } from 'lucide-react';

interface UsageData {
  totalCalls: number;
  byEndpoint: Record<string, number>;
  byDate: Record<string, number>;
  billing: {
    freeLimit: number;
    freeCallsUsed: number;
    remainingFree: number;
    overageCalls: number;
    overagePricePer1k: number;
    projectedCost: number;
    usagePercent: number;
  };
}

export default function ApiUsagePage() {
  const { theme } = useTheme();

  const { data: usage, isLoading } = useQuery<UsageData>({
    queryKey: ['apiUsageDetail'],
    queryFn: async () => {
      const res = await api.get(apiEndpoints.apiUsage.current);
      return res.data;
    },
  });

  const endpointEntries = Object.entries(usage?.byEndpoint || {}).sort(
    (a, b) => b[1] - a[1]
  );

  const dateEntries = Object.entries(usage?.byDate || {}).sort(
    (a, b) => a[0].localeCompare(b[0])
  );

  const maxDateCalls = Math.max(...dateEntries.map(([, v]) => v), 1);
  const maxEndpointCalls = Math.max(...endpointEntries.map(([, v]) => v), 1);

  return (
    <div className="space-y-8 max-w-6xl">
      <div>
        <h1 className="text-2xl font-bold text-text-primary mb-1 flex items-center gap-3">
          <Activity size={24} style={{ color: theme?.colors?.primary }} />
          API Usage Analytics
        </h1>
        <p className="text-text-secondary">
          Real-time monitoring of your API consumption and billing metrics
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="card">
          <p className="text-sm text-text-secondary mb-1">Total Calls (MTD)</p>
          <p className="text-2xl font-bold text-text-primary">
            {usage?.totalCalls?.toLocaleString() || '0'}
          </p>
          <p className="text-xs text-green-600 mt-2 flex items-center gap-1">
            <TrendingUp size={12} />
            Live tracking
          </p>
        </div>
        <div className="card">
          <p className="text-sm text-text-secondary mb-1">Remaining Quota</p>
          <p className="text-2xl font-bold text-green-600">
            {usage?.billing?.remainingFree?.toLocaleString() || '0'}
          </p>
          <p className="text-xs text-text-secondary mt-2">
            of {usage?.billing?.freeLimit?.toLocaleString()} included
          </p>
        </div>
        <div className="card">
          <p className="text-sm text-text-secondary mb-1">Overage Calls</p>
          <p className={`text-2xl font-bold ${
            (usage?.billing?.overageCalls || 0) > 0 ? 'text-amber-600' : 'text-text-secondary'
          }`}>
            {usage?.billing?.overageCalls?.toLocaleString() || '0'}
          </p>
          <p className="text-xs text-text-secondary mt-2">
            @ ${usage?.billing?.overagePricePer1k?.toFixed(2)}/1K calls
          </p>
        </div>
        <div className="card">
          <p className="text-sm text-text-secondary mb-1">Projected Cost</p>
          <p className="text-2xl font-bold text-text-primary">
            ${usage?.billing?.projectedCost?.toFixed(2) || '0.00'}
          </p>
          <p className="text-xs text-text-secondary mt-2">Estimated this period</p>
        </div>
      </div>

      <div className="card">
        <div className="flex items-center justify-between mb-6">
          <h3 className="font-semibold text-text-primary">Monthly Quota Usage</h3>
          <span className="text-sm font-medium text-text-primary">
            {usage?.billing?.usagePercent?.toFixed(1)}%
          </span>
        </div>
        <div className="h-4 bg-gray-100 rounded-full overflow-hidden mb-3">
          <div
            className="h-full rounded-full transition-all duration-500"
            style={{
              width: `${Math.min(100, usage?.billing?.usagePercent || 0)}%`,
              backgroundColor:
                (usage?.billing?.usagePercent || 0) > 90
                  ? '#ef4444'
                  : (usage?.billing?.usagePercent || 0) > 70
                  ? '#f59e0b'
                  : theme?.colors?.primary || '#3b82f6',
            }}
          />
        </div>
        {usage && usage.billing && usage.billing.usagePercent > 80 && (
          <div className="flex items-start gap-2 p-3 bg-amber-50 border border-amber-200 rounded-lg text-amber-700 text-sm">
            <AlertTriangle size={16} className="mt-0.5 flex-shrink-0" />
            <p>
              You&apos;ve used {usage.billing.usagePercent.toFixed(1)}% of your monthly API quota.
              Consider upgrading your plan to avoid overage charges.
            </p>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card">
          <h3 className="font-semibold text-text-primary mb-6">Daily Usage</h3>
          {dateEntries.length > 0 ? (
            <div className="space-y-3">
              {dateEntries.map(([date, count]) => (
                <div key={date} className="space-y-1">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-text-secondary">{date}</span>
                    <span className="font-medium text-text-primary">
                      {count.toLocaleString()}
                    </span>
                  </div>
                  <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{
                        width: `${(count / maxDateCalls) * 100}%`,
                        backgroundColor: theme?.colors?.primary || '#3b82f6',
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-text-secondary">No usage data yet</div>
          )}
        </div>

        <div className="card">
          <h3 className="font-semibold text-text-primary mb-6">Top Endpoints</h3>
          {endpointEntries.length > 0 ? (
            <div className="space-y-4">
              {endpointEntries.slice(0, 8).map(([endpoint, count]) => (
                <div key={endpoint} className="space-y-1">
                  <div className="flex items-center justify-between text-sm">
                    <code className="text-text-primary bg-gray-50 px-2 py-0.5 rounded text-xs truncate max-w-[240px]">
                      {endpoint}
                    </code>
                    <span className="font-medium text-text-primary ml-2">
                      {count.toLocaleString()}
                    </span>
                  </div>
                  <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{
                        width: `${(count / maxEndpointCalls) * 100}%`,
                        backgroundColor: theme?.colors?.secondary || '#6366f1',
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-text-secondary">No endpoint data yet</div>
          )}
        </div>
      </div>
    </div>
  );
}
