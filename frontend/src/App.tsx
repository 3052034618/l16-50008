import { Routes, Route, Navigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import api, { apiEndpoints } from '@/lib/api';
import { useAuthStore } from '@/stores/auth';
import PublicLayout from '@/layouts/PublicLayout';
import AuthLayout from '@/layouts/AuthLayout';
import AdminLayout from '@/layouts/AdminLayout';
import LandingPage from '@/pages/LandingPage';
import LoginPage from '@/pages/LoginPage';
import RegisterTenantPage from '@/pages/RegisterTenantPage';
import AcceptInvitationPage from '@/pages/AcceptInvitationPage';
import DashboardPage from '@/pages/DashboardPage';
import ProjectsPage from '@/pages/ProjectsPage';
import MembersPage from '@/pages/admin/MembersPage';
import InvitationsPage from '@/pages/admin/InvitationsPage';
import BillingPage from '@/pages/admin/BillingPage';
import ApiUsagePage from '@/pages/admin/ApiUsagePage';
import ThemeSettingsPage from '@/pages/admin/ThemeSettingsPage';
import AuditLogsPage from '@/pages/admin/AuditLogsPage';

function ProtectedRoute({ children, requireAdmin = false }: { children: JSX.Element; requireAdmin?: boolean }) {
  const { isAuthenticated, isLoading, user } = useAuthStore();

  if (isLoading && !isAuthenticated) {
    return <div className="min-h-screen flex items-center justify-center">Loading...</div>;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (requireAdmin && user && !['OWNER', 'ADMIN'].includes(user.role)) {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
}

export default function App() {
  const { isAuthenticated, setUser, setTenant } = useAuthStore();

  useQuery({
    queryKey: ['me'],
    queryFn: async () => {
      try {
        const [userRes, tenantRes] = await Promise.all([
          api.get(apiEndpoints.auth.me),
          api.get(apiEndpoints.tenants.config),
        ]);
        setUser(userRes.data);
        setTenant(tenantRes.data);
        return { user: userRes.data, tenant: tenantRes.data };
      } catch (e) {
        throw e;
      }
    },
    enabled: isAuthenticated,
    retry: false,
    staleTime: 60000,
  });

  return (
    <Routes>
      <Route element={<PublicLayout />}>
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterTenantPage />} />
        <Route path="/invitation/:token" element={<AcceptInvitationPage />} />
      </Route>

      <Route path="/app" element={<ProtectedRoute><AuthLayout /></ProtectedRoute>}>
        <Route index element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard" element={<DashboardPage />} />
        <Route path="projects" element={<ProjectsPage />} />
      </Route>

      <Route path="/admin" element={<ProtectedRoute requireAdmin><AdminLayout /></ProtectedRoute>}>
        <Route index element={<Navigate to="members" replace />} />
        <Route path="members" element={<MembersPage />} />
        <Route path="invitations" element={<InvitationsPage />} />
        <Route path="billing" element={<BillingPage />} />
        <Route path="api-usage" element={<ApiUsagePage />} />
        <Route path="theme" element={<ThemeSettingsPage />} />
        <Route path="audit" element={<AuditLogsPage />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
