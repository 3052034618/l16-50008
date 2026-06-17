import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Users,
  Mail,
  CreditCard,
  Activity,
  Palette,
  Shield,
  LogOut,
  ArrowLeft,
  ChevronRight,
} from 'lucide-react';
import { useAuthStore } from '@/stores/auth';
import { useTheme } from '@/providers/ThemeProvider';

const navItems = [
  { path: '/admin/members', label: 'Members', icon: Users },
  { path: '/admin/invitations', label: 'Invitations', icon: Mail },
  { path: '/admin/billing', label: 'Billing', icon: CreditCard },
  { path: '/admin/api-usage', label: 'API Usage', icon: Activity },
  { path: '/admin/theme', label: 'Theme', icon: Palette },
  { path: '/admin/audit', label: 'Audit Logs', icon: Shield },
];

export default function AdminLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout, tenant } = useAuthStore();
  const { theme } = useTheme();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-surface flex">
      <aside className="w-64 bg-white border-r border-gray-200 min-h-screen">
        <div className="h-16 flex items-center px-4 border-b border-gray-100">
          <button
            onClick={() => navigate('/app/dashboard')}
            className="flex items-center gap-2 text-sm text-text-secondary hover:text-primary transition-colors"
          >
            <ArrowLeft size={16} />
            Back to App
          </button>
        </div>

        <div className="px-4 py-6 border-b border-gray-100">
          <div className="flex items-center gap-3 mb-4">
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center text-white font-bold"
              style={{ backgroundColor: theme?.colors?.primary || '#3b82f6' }}
            >
              {tenant?.name?.[0] || theme?.tenantName?.[0] || 'S'}
            </div>
            <div>
              <h2 className="font-semibold text-text-primary">Admin Console</h2>
              <p className="text-xs text-text-secondary">{tenant?.name || theme?.tenantName}</p>
            </div>
          </div>
        </div>

        <nav className="p-3 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path;
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-primary/10 text-primary'
                    : 'text-text-secondary hover:bg-gray-50 hover:text-text-primary'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon size={18} />
                  {item.label}
                </span>
                {isActive && <ChevronRight size={16} />}
              </Link>
            );
          })}
        </nav>

        <div className="absolute bottom-0 left-0 right-0 p-4 border-t border-gray-100">
          <div className="flex items-center gap-3 mb-3">
            <div
              className="w-9 h-9 rounded-full flex items-center justify-center text-white font-medium text-sm"
              style={{ backgroundColor: theme?.colors?.secondary || '#6366f1' }}
            >
              {user?.firstName?.[0]}
              {user?.lastName?.[0]}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-text-primary truncate">
                {user?.firstName} {user?.lastName}
              </p>
              <p className="text-xs text-text-secondary truncate">{user?.email}</p>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 text-sm text-text-secondary hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
          >
            <LogOut size={16} />
            Logout
          </button>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        <main className="flex-1 p-6 lg:p-10 overflow-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
