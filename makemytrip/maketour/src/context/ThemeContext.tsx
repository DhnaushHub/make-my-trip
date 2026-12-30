import React, { createContext, useContext, useEffect, useState } from 'react';

export type ThemePreset = 'light' | 'dark';

interface ThemeContextValue {
  theme: ThemePreset;
  setTheme: (theme: ThemePreset) => void;
  cycleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [theme, setTheme] = useState<ThemePreset>(() => {
    try {
      const previous = localStorage.getItem('makemytrip_theme');
      if (previous === 'light' || previous === 'dark') return previous;
    } catch (error) {
      console.warn('Failed to read theme from localStorage:', error);
      // Fall through to the system preference.
    }

    return typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches
      ? 'dark'
      : 'light';
  });

  useEffect(() => {
    let savedPreference = false;
    try {
      savedPreference = localStorage.getItem('makemytrip_theme') === 'light' || localStorage.getItem('makemytrip_theme') === 'dark';
    } catch (error) {
      console.warn('Failed to check theme preference:', error);
      savedPreference = false;
    }

    if (savedPreference) return;

    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const followSystem = (event: MediaQueryListEvent) => setTheme(event.matches ? 'dark' : 'light');
    media.addEventListener('change', followSystem);
    return () => media.removeEventListener('change', followSystem);
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.documentElement.style.colorScheme = theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute(
      'content',
      theme === 'dark' ? '#101c26' : '#f8fbf8'
    );
    try {
      localStorage.setItem('makemytrip_theme', theme);
    } catch (error) {
      console.warn('Failed to save theme to localStorage:', error);
      // Theme remains usable for the current page session.
    }
  }, [theme]);

  const cycleTheme = () => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  };

  return (
    <ThemeContext.Provider value={{ theme, setTheme, cycleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
};

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used inside ThemeProvider');
  return ctx;
}
