import { Link } from 'react-router-dom';
import { useTheme } from '@/providers/ThemeProvider';

export default function LandingPage() {
  const { theme } = useTheme();

  return (
    <div>
      <section className="py-20 lg:py-32">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto">
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-text-primary tracking-tight mb-6">
              Multi-tenant SaaS
              <span
                className="block mt-2"
                style={{ color: theme?.colors?.primary || '#3b82f6' }}
              >
                Built for Scale
              </span>
            </h1>
            <p className="text-xl text-text-secondary mb-10">
              Enterprise-grade multi-tenant platform with schema-level data isolation,
              custom domains, metered billing, and complete audit visibility.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link to="/register" className="btn-primary px-8 py-3 text-base">
                Start Free Trial
              </Link>
              <Link to="/login" className="btn-secondary px-8 py-3 text-base">
                Sign In
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {[
              {
                title: 'Schema Isolation',
                desc: 'Each tenant gets an independent database schema with zero data leakage risk.',
                icon: '🔐',
              },
              {
                title: 'Custom Domains',
                desc: 'Bind branded subdomains or custom domains. Automatic routing included.',
                icon: '🌐',
              },
              {
                title: 'Metered Billing',
                desc: 'Track every API call in real-time with tiered pricing and monthly invoicing.',
                icon: '💰',
              },
              {
                title: 'Role-Based Access',
                desc: 'Granular permissions with Owner, Admin, Member, and Viewer roles.',
                icon: '👥',
              },
              {
                title: 'Custom Branding',
                desc: 'Customize colors, logos, and themes to match your brand identity.',
                icon: '🎨',
              },
              {
                title: 'Audit Trail',
                desc: 'Comprehensive activity logs for compliance, security, and debugging.',
                icon: '📋',
              },
            ].map((feature) => (
              <div key={feature.title} className="card">
                <div className="text-4xl mb-4">{feature.icon}</div>
                <h3 className="text-lg font-semibold text-text-primary mb-2">{feature.title}</h3>
                <p className="text-text-secondary text-sm leading-relaxed">{feature.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
