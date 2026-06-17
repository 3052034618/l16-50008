import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api, { apiEndpoints } from '@/lib/api';
import { useTheme } from '@/providers/ThemeProvider';
import { useAuthStore } from '@/stores/auth';
import { CreditCard, CheckCircle, Clock, AlertTriangle, FileText, Zap, RefreshCw } from 'lucide-react';
import type { BillingTier, InvoiceStatus } from '@prisma/client';

interface BillingSummary {
  tier: BillingTier;
  tierName: string;
  freeApiCalls: number;
  overagePricePer1k: number;
  invoices: { total: number; pending: number; overdue: number };
  totalSpent: number;
  nextBillingDate: string;
}

interface Invoice {
  id: string;
  invoiceNumber: string;
  billingPeriod: string;
  totalApiCalls: number;
  amount: number;
  status: InvoiceStatus;
  issuedAt: string;
  dueDate: string;
  items: { description: string; quantity: number; unitPrice: number; amount: number }[];
}

const tierConfig: Record<BillingTier, {
  name: string;
  price: string;
  apiCalls: string;
  features: string[];
  highlight: boolean;
}> = {
  FREE: {
    name: 'Free',
    price: '$0',
    apiCalls: '10K',
    features: ['10,000 API calls/mo', 'Community Support', 'Basic analytics', 'Email support'],
    highlight: false,
  },
  BASIC: {
    name: 'Basic',
    price: '$49',
    apiCalls: '100K',
    features: ['100K API calls/mo', 'Priority support', 'Advanced analytics', 'Custom branding', 'Audit logs'],
    highlight: false,
  },
  PRO: {
    name: 'Pro',
    price: '$299',
    apiCalls: '1M',
    features: ['1M API calls/mo', 'Dedicated support', 'Full analytics suite', 'SSO integration', 'API SLAs'],
    highlight: true,
  },
  ENTERPRISE: {
    name: 'Enterprise',
    price: '$999+',
    apiCalls: '10M+',
    features: ['Custom API limits', 'Dedicated account manager', 'On-prem deployment', 'Custom contracts', '99.99% SLA'],
    highlight: false,
  },
};

export default function BillingPage() {
  const queryClient = useQueryClient();
  const { theme } = useTheme();
  const { user } = useAuthStore();

  const { data: summary } = useQuery<BillingSummary>({
    queryKey: ['billingSummary'],
    queryFn: async () => {
      const res = await api.get(apiEndpoints.billing.summary);
      return res.data;
    },
  });

  const { data: invoices } = useQuery<Invoice[]>({
    queryKey: ['invoices'],
    queryFn: async () => {
      const res = await api.get(apiEndpoints.billing.invoices);
      return res.data;
    },
  });

  const updateTier = useMutation({
    mutationFn: async (tier: BillingTier) => {
      const res = await api.put(apiEndpoints.tenants.updateTier, { tier });
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['billingSummary'] });
    },
  });

  const generateInvoice = useMutation({
    mutationFn: async () => {
      const res = await api.post(apiEndpoints.billing.generateCurrent);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['invoices'] });
    },
  });

  const statusConfig: Record<InvoiceStatus, { label: string; icon: any; color: string; bg: string }> = {
    DRAFT: { label: 'Draft', icon: FileText, color: 'text-gray-600', bg: 'bg-gray-50' },
    PENDING: { label: 'Pending', icon: Clock, color: 'text-amber-600', bg: 'bg-amber-50' },
    PAID: { label: 'Paid', icon: CheckCircle, color: 'text-green-600', bg: 'bg-green-50' },
    OVERDUE: { label: 'Overdue', icon: AlertTriangle, color: 'text-red-600', bg: 'bg-red-50' },
    CANCELLED: { label: 'Cancelled', icon: FileText, color: 'text-gray-600', bg: 'bg-gray-50' },
  };

  return (
    <div className="space-y-10 max-w-6xl">
      <div>
        <h1 className="text-2xl font-bold text-text-primary mb-1 flex items-center gap-3">
          <CreditCard size={24} style={{ color: theme?.colors?.primary }} />
          Billing & Plans
        </h1>
        <p className="text-text-secondary">
          Manage your subscription, view invoices, and track your usage
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="card">
          <p className="text-sm text-text-secondary mb-1">Current Plan</p>
          <p className="text-2xl font-bold text-text-primary">{summary?.tierName}</p>
        </div>
        <div className="card">
          <p className="text-sm text-text-secondary mb-1">API Calls Included</p>
          <p className="text-2xl font-bold text-text-primary">
            {summary?.freeApiCalls?.toLocaleString()}
          </p>
        </div>
        <div className="card">
          <p className="text-sm text-text-secondary mb-1">Total Spent (LTM)</p>
          <p className="text-2xl font-bold text-text-primary">${summary?.totalSpent?.toFixed(2)}</p>
        </div>
        <div className="card">
          <p className="text-sm text-text-secondary mb-1">Outstanding Invoices</p>
          <p className="text-2xl font-bold text-text-primary">
            {summary?.invoices?.pending || 0}
          </p>
        </div>
      </div>

      <div>
        <h2 className="text-lg font-semibold text-text-primary mb-4">Upgrade Plan</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {(Object.keys(tierConfig) as BillingTier[]).map((tier) => {
            const config = tierConfig[tier];
            const isCurrent = summary?.tier === tier;
            return (
              <div
                key={tier}
                className={`relative rounded-2xl p-6 border-2 transition-all ${
                  config.highlight
                    ? 'border-primary shadow-lg scale-[1.02]'
                    : isCurrent
                    ? 'border-primary/50 bg-primary/5'
                    : 'border-gray-200 bg-white'
                }`}
              >
                {config.highlight && (
                  <span
                    className="absolute -top-3 left-6 px-3 py-1 rounded-full text-xs font-semibold text-white"
                    style={{ backgroundColor: theme?.colors?.primary || '#3b82f6' }}
                  >
                    MOST POPULAR
                  </span>
                )}
                {isCurrent && (
                  <span className="absolute -top-3 left-6 px-3 py-1 rounded-full text-xs font-semibold bg-green-500 text-white">
                    CURRENT
                  </span>
                )}
                <div className="mb-4">
                  <h3 className="text-lg font-bold text-text-primary">{config.name}</h3>
                  <div className="mt-2">
                    <span className="text-3xl font-bold text-text-primary">{config.price}</span>
                    <span className="text-text-secondary text-sm">/month</span>
                  </div>
                  <p className="text-sm text-text-secondary mt-1">
                    <Zap size={12} className="inline mr-1" />
                    {config.apiCalls} API calls included
                  </p>
                </div>
                <ul className="space-y-2 mb-6 min-h-[160px]">
                  {config.features.map((f) => (
                    <li key={f} className="text-sm text-text-secondary flex items-start gap-2">
                      <CheckCircle size={14} className="text-green-500 mt-0.5 flex-shrink-0" />
                      {f}
                    </li>
                  ))}
                </ul>
                <button
                  onClick={() => user?.role === 'OWNER' && updateTier.mutate(tier)}
                  disabled={isCurrent || user?.role !== 'OWNER'}
                  className={`w-full py-2.5 rounded-lg font-medium transition-all ${
                    isCurrent
                      ? 'bg-gray-100 text-text-secondary cursor-default'
                      : config.highlight
                      ? 'btn-primary'
                      : 'btn-secondary'
                  } disabled:opacity-50`}
                >
                  {isCurrent ? 'Current Plan' : 'Upgrade'}
                </button>
              </div>
            );
          })}
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-text-primary">Invoices</h2>
          {user?.role === 'OWNER' && (
            <button
              onClick={() => generateInvoice.mutate()}
              className="btn-secondary text-sm flex items-center gap-2"
            >
              <RefreshCw size={14} className={generateInvoice.isPending ? 'animate-spin' : ''} />
              Generate Last Month
            </button>
          )}
        </div>

        <div className="card p-0 overflow-hidden">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50/50">
                <th className="text-left px-6 py-3 text-xs font-semibold text-text-secondary uppercase">
                  Invoice
                </th>
                <th className="text-left px-6 py-3 text-xs font-semibold text-text-secondary uppercase">
                  Period
                </th>
                <th className="text-left px-6 py-3 text-xs font-semibold text-text-secondary uppercase">
                  API Calls
                </th>
                <th className="text-left px-6 py-3 text-xs font-semibold text-text-secondary uppercase">
                  Amount
                </th>
                <th className="text-left px-6 py-3 text-xs font-semibold text-text-secondary uppercase">
                  Status
                </th>
                <th className="text-left px-6 py-3 text-xs font-semibold text-text-secondary uppercase">
                  Due Date
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {invoices?.map((inv) => {
                const status = statusConfig[inv.status];
                const Icon = status.icon;
                return (
                  <tr key={inv.id} className="hover:bg-gray-50/50">
                    <td className="px-6 py-4">
                      <p className="font-medium text-text-primary">{inv.invoiceNumber}</p>
                      <p className="text-xs text-text-secondary">
                        Issued {new Date(inv.issuedAt || '').toLocaleDateString()}
                      </p>
                    </td>
                    <td className="px-6 py-4 text-sm text-text-primary">{inv.billingPeriod}</td>
                    <td className="px-6 py-4 text-sm text-text-primary">
                      {inv.totalApiCalls?.toLocaleString()}
                    </td>
                    <td className="px-6 py-4 font-semibold text-text-primary">
                      ${Number(inv.amount).toFixed(2)}
                    </td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium ${status.bg} ${status.color}`}>
                        <Icon size={12} />
                        {status.label}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-text-secondary">
                      {inv.dueDate ? new Date(inv.dueDate).toLocaleDateString() : '-'}
                    </td>
                  </tr>
                );
              })}
              {(!invoices || invoices.length === 0) && (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-text-secondary">
                    No invoices yet. Your first invoice will be generated at the end of the billing period.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
