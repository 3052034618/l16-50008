import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api, { apiEndpoints } from '@/lib/api';
import { useTheme } from '@/providers/ThemeProvider';
import { Palette, Upload, RefreshCw, CheckCircle, Image as ImageIcon } from 'lucide-react';

const presetColors = [
  { primary: '#3b82f6', secondary: '#6366f1', name: 'Ocean Blue' },
  { primary: '#10b981', secondary: '#14b8a6', name: 'Emerald' },
  { primary: '#f59e0b', secondary: '#f97316', name: 'Sunset' },
  { primary: '#ef4444', secondary: '#f43f5e', name: 'Rose' },
  { primary: '#8b5cf6', secondary: '#a855f7', name: 'Purple' },
  { primary: '#06b6d4', secondary: '#0ea5e9', name: 'Cyan' },
  { primary: '#ec4899', secondary: '#f43f5e', name: 'Pink' },
  { primary: '#64748b', secondary: '#475569', name: 'Slate' },
];

export default function ThemeSettingsPage() {
  const queryClient = useQueryClient();
  const { theme, refreshTheme, applyTheme } = useTheme();
  const [primaryColor, setPrimaryColor] = useState(theme?.primaryColor || '#3b82f6');
  const [secondaryColor, setSecondaryColor] = useState(theme?.secondaryColor || '#6366f1');
  const [logoUrl, setLogoUrl] = useState(theme?.logoUrl || '');
  const [saved, setSaved] = useState(false);

  const updateTheme = useMutation({
    mutationFn: async () => {
      const res = await api.put(apiEndpoints.theme.update, {
        primaryColor,
        secondaryColor,
        logoUrl: logoUrl || null,
      });
      return res.data;
    },
    onSuccess: (data) => {
      applyTheme(data);
      queryClient.invalidateQueries({ queryKey: ['theme'] });
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    },
  });

  const handlePresetSelect = (preset: typeof presetColors[0]) => {
    setPrimaryColor(preset.primary);
    setSecondaryColor(preset.secondary);
  };

  const handleReset = async () => {
    setPrimaryColor('#3b82f6');
    setSecondaryColor('#6366f1');
    setLogoUrl('');
  };

  return (
    <div className="space-y-8 max-w-4xl">
      <div>
        <h1 className="text-2xl font-bold text-text-primary mb-1 flex items-center gap-3">
          <Palette size={24} style={{ color: theme?.colors?.primary }} />
          Theme Settings
        </h1>
        <p className="text-text-secondary">
          Customize colors, branding, and appearance for your workspace
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="space-y-6">
          <div className="card">
            <h3 className="font-semibold text-text-primary mb-4">Color Presets</h3>
            <div className="grid grid-cols-4 gap-3">
              {presetColors.map((preset) => (
                <button
                  key={preset.name}
                  onClick={() => handlePresetSelect(preset)}
                  className={`group relative rounded-xl p-3 border-2 transition-all ${
                    primaryColor === preset.primary && secondaryColor === preset.secondary
                      ? 'border-primary shadow-sm'
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                  title={preset.name}
                >
                  <div className="flex gap-1 mb-2">
                    <div
                      className="w-full h-8 rounded-md"
                      style={{ backgroundColor: preset.primary }}
                    />
                    <div
                      className="w-1/2 h-8 rounded-md -ml-3"
                      style={{ backgroundColor: preset.secondary }}
                    />
                  </div>
                  <p className="text-xs text-text-secondary text-center">{preset.name}</p>
                  {primaryColor === preset.primary && secondaryColor === preset.secondary && (
                    <div
                      className="absolute -top-2 -right-2 w-6 h-6 rounded-full flex items-center justify-center text-white"
                      style={{ backgroundColor: preset.primary }}
                    >
                      <CheckCircle size={14} />
                    </div>
                  )}
                </button>
              ))}
            </div>
          </div>

          <div className="card space-y-5">
            <h3 className="font-semibold text-text-primary">Custom Colors</h3>

            <div>
              <label className="label">Primary Color</label>
              <div className="flex gap-3">
                <div className="relative">
                  <input
                    type="color"
                    value={primaryColor}
                    onChange={(e) => setPrimaryColor(e.target.value)}
                    className="w-12 h-12 rounded-lg border-2 border-gray-200 cursor-pointer"
                  />
                </div>
                <input
                  type="text"
                  value={primaryColor}
                  onChange={(e) => setPrimaryColor(e.target.value)}
                  className="input flex-1 font-mono uppercase"
                  pattern="^#[A-Fa-f0-9]{6}$"
                />
              </div>
            </div>

            <div>
              <label className="label">Secondary Color</label>
              <div className="flex gap-3">
                <div className="relative">
                  <input
                    type="color"
                    value={secondaryColor}
                    onChange={(e) => setSecondaryColor(e.target.value)}
                    className="w-12 h-12 rounded-lg border-2 border-gray-200 cursor-pointer"
                  />
                </div>
                <input
                  type="text"
                  value={secondaryColor}
                  onChange={(e) => setSecondaryColor(e.target.value)}
                  className="input flex-1 font-mono uppercase"
                  pattern="^#[A-Fa-f0-9]{6}$"
                />
              </div>
            </div>
          </div>

          <div className="card">
            <h3 className="font-semibold text-text-primary mb-4">Custom Logo</h3>
            <label className="label">Logo URL</label>
            <div className="flex gap-3">
              <div className="relative flex-1">
                <ImageIcon size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary" />
                <input
                  type="url"
                  value={logoUrl}
                  onChange={(e) => setLogoUrl(e.target.value)}
                  placeholder="https://.../logo.png"
                  className="input pl-9"
                />
              </div>
              <button className="btn-secondary flex items-center gap-2">
                <Upload size={16} />
                Upload
              </button>
            </div>
            {logoUrl && (
              <div className="mt-4 p-4 bg-gray-50 rounded-xl flex items-center justify-center">
                <img
                  src={logoUrl}
                  alt="Logo preview"
                  className="max-h-16 max-w-xs object-contain"
                  onError={(e) => ((e.target as HTMLImageElement).style.display = 'none')}
                />
              </div>
            )}
          </div>

          <div className="flex gap-3">
            <button
              onClick={handleReset}
              className="btn-secondary flex items-center gap-2"
            >
              <RefreshCw size={16} />
              Reset Defaults
            </button>
            <button
              onClick={() => updateTheme.mutate()}
              disabled={updateTheme.isPending}
              className="btn-primary flex-1 disabled:opacity-50"
            >
              {updateTheme.isPending ? (
                <RefreshCw size={16} className="inline mr-2 animate-spin" />
              ) : saved ? (
                <CheckCircle size={16} className="inline mr-2" />
              ) : null}
              {updateTheme.isPending ? 'Saving...' : saved ? 'Saved!' : 'Save Changes'}
            </button>
          </div>
        </div>

        <div className="space-y-6">
          <div className="card">
            <h3 className="font-semibold text-text-primary mb-4">Live Preview</h3>

            <div
              className="rounded-xl border overflow-hidden"
              style={{
                borderColor: `${primaryColor}30`,
              }}
            >
              <div
                className="px-4 py-3 flex items-center justify-between"
                style={{ backgroundColor: primaryColor }}
              >
                <div className="flex items-center gap-2">
                  {logoUrl ? (
                    <img src={logoUrl} alt="Logo" className="h-6" />
                  ) : (
                    <div className="w-8 h-8 rounded-lg bg-white/20 flex items-center justify-center text-white font-bold text-sm">
                      S
                    </div>
                  )}
                  <span className="font-semibold text-white text-sm">Your Workspace</span>
                </div>
                <div className="flex gap-2">
                  <div className="w-8 h-8 rounded-full bg-white/20" />
                </div>
              </div>

              <div className="p-4 bg-white space-y-4">
                <button
                  className="text-white px-4 py-2 rounded-lg text-sm font-medium"
                  style={{ backgroundColor: primaryColor }}
                >
                  Primary Button
                </button>
                <button
                  className="text-white px-4 py-2 rounded-lg text-sm font-medium"
                  style={{ backgroundColor: secondaryColor }}
                >
                  Secondary Button
                </button>

                <div className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-600">Progress</span>
                    <span className="font-medium" style={{ color: primaryColor }}>72%</span>
                  </div>
                  <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full"
                      style={{ width: '72%', backgroundColor: primaryColor }}
                    />
                  </div>
                </div>

                <div
                  className="p-3 rounded-lg border"
                  style={{ borderColor: `${secondaryColor}30`, backgroundColor: `${secondaryColor}08` }}
                >
                  <p className="text-sm" style={{ color: secondaryColor }}>
                    ✨ Information banner with accent colors
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <div
                    className="w-9 h-9 rounded-full flex items-center justify-center text-white text-sm font-medium"
                    style={{ backgroundColor: secondaryColor }}
                  >
                    JD
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-800">User Name</p>
                    <p className="text-xs text-gray-500">user@example.com</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="card">
            <h3 className="font-semibold text-text-primary mb-4">Generated Colors</h3>
            <div className="grid grid-cols-2 gap-4">
              {[
                { label: 'Primary', color: primaryColor },
                { label: 'Primary Light', color: lightenColor(primaryColor, 20) },
                { label: 'Primary Dark', color: darkenColor(primaryColor, 20) },
                { label: 'Secondary', color: secondaryColor },
                { label: 'Secondary Light', color: lightenColor(secondaryColor, 20) },
                { label: 'Secondary Dark', color: darkenColor(secondaryColor, 20) },
              ].map((c) => (
                <div key={c.label} className="flex items-center gap-3">
                  <div
                    className="w-10 h-10 rounded-lg border border-gray-200"
                    style={{ backgroundColor: c.color }}
                  />
                  <div>
                    <p className="text-sm font-medium text-text-primary">{c.label}</p>
                    <p className="text-xs text-text-secondary font-mono uppercase">{c.color}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function lightenColor(hex: string, percent: number): string {
  const num = parseInt(hex.replace('#', ''), 16);
  const amt = Math.round(2.55 * percent);
  const R = Math.min(255, (num >> 16) + amt);
  const G = Math.min(255, ((num >> 8) & 0x00ff) + amt);
  const B = Math.min(255, (num & 0x0000ff) + amt);
  return `#${((1 << 24) + (R << 16) + (G << 8) + B).toString(16).slice(1)}`;
}

function darkenColor(hex: string, percent: number): string {
  return lightenColor(hex, -percent);
}
