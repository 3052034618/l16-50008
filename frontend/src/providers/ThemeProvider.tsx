import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import api, { apiEndpoints } from '@/lib/api';

interface ThemeColors {
  primary: string;
  primaryLight: string;
  primaryDark: string;
  secondary: string;
  secondaryLight: string;
  secondaryDark: string;
}

interface Theme {
  tenantName: string;
  primaryColor: string;
  secondaryColor: string;
  logoUrl: string | null;
  colors: ThemeColors;
}

interface ThemeContextType {
  theme: Theme | null;
  loading: boolean;
  applyTheme: (theme: Theme) => void;
  refreshTheme: () => Promise<void>;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<Theme | null>(null);
  const [loading, setLoading] = useState(true);

  const applyTheme = (themeData: Theme) => {
    const root = document.documentElement;
    root.style.setProperty('--color-primary', themeData.colors.primary);
    root.style.setProperty('--color-primary-light', themeData.colors.primaryLight);
    root.style.setProperty('--color-primary-dark', themeData.colors.primaryDark);
    root.style.setProperty('--color-secondary', themeData.colors.secondary);
    root.style.setProperty('--color-secondary-light', themeData.colors.secondaryLight);
    root.style.setProperty('--color-secondary-dark', themeData.colors.secondaryDark);
    document.title = themeData.tenantName;
    setTheme(themeData);
  };

  const refreshTheme = async () => {
    try {
      const response = await api.get(apiEndpoints.theme.get);
      applyTheme(response.data);
    } catch (e) {
      console.warn('Failed to load theme');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refreshTheme();
  }, []);

  return (
    <ThemeContext.Provider value={{ theme, loading, applyTheme, refreshTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within ThemeProvider');
  }
  return context;
}
