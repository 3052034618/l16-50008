import { Outlet } from 'react-router-dom';
import { useTheme } from '@/providers/ThemeProvider';

export default function PublicLayout() {
  const { theme } = useTheme();

  return (
    <div className="min-h-screen bg-surface">
      <header className="border-b border-gray-200 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div
              className="w-8 h-8 rounded-lg flex items-center justify-center text-white font-bold"
              style={{ backgroundColor: theme?.colors?.primary || '#3b82f6' }}
            >
              S
            </div>
            <span className="font-bold text-lg text-text-primary">
              {theme?.tenantName || 'SaaS Platform'}
            </span>
          </div>
          <nav className="flex items-center gap-4">
            <a href="/login" className="text-text-secondary hover:text-primary transition-colors text-sm font-medium">
              Sign In
            </a>
            <a href="/register" className="btn-primary text-sm py-2 px-4">
              Get Started
            </a>
          </nav>
        </div>
      </header>
      <main className="flex-1">
        <Outlet />
      </main>
    </div>
  );
}
