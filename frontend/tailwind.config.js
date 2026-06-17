/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: 'var(--color-primary, #3b82f6)',
          light: 'var(--color-primary-light, #60a5fa)',
          dark: 'var(--color-primary-dark, #2563eb)',
        },
        secondary: {
          DEFAULT: 'var(--color-secondary, #6366f1)',
          light: 'var(--color-secondary-light, #818cf8)',
          dark: 'var(--color-secondary-dark, #4f46e5)',
        },
        background: 'var(--color-background, #ffffff)',
        surface: 'var(--color-surface, #f8fafc)',
        text: {
          primary: 'var(--color-text-primary, #0f172a)',
          secondary: 'var(--color-text-secondary, #64748b)',
        },
      },
      borderRadius: {
        tenant: 'var(--border-radius, 8px)',
      },
    },
  },
  plugins: [],
};
