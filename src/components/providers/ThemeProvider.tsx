'use client';

import { createContext, useContext, useEffect, useState, useCallback } from 'react';

export type Theme = 'light' | 'dark';
export type ThemeMode = Theme | 'system';
export type SidebarSize = 'compact' | 'standard' | 'wide';
export type FontFamily = 'Inter' | 'Arial' | 'Georgia' | 'Roboto';
export const appearanceColors = { orange: '#F97316', teal: '#0F766E', blue: '#2563EB', purple: '#9333EA', pink: '#DB2777', yellow: '#CA8A04', red: '#DC2626' } as const;
export type AppearanceColor = keyof typeof appearanceColors;

interface ThemeContextValue {
  theme: Theme;
  mode: ThemeMode;
  setTheme: (theme: Theme) => void;
  setMode: (mode: ThemeMode) => void;
  toggleTheme: () => void;
  accentColor: AppearanceColor;
  setAccentColor: (color: AppearanceColor) => void;
  sidebarSize: SidebarSize;
  setSidebarSize: (size: SidebarSize) => void;
  fontFamily: FontFamily;
  setFontFamily: (font: FontFamily) => void;
}

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);
const MODE_KEY = 'hrm-theme';

function storedMode(): ThemeMode {
  try {
    const value = window.localStorage.getItem(MODE_KEY);
    if (value === 'light' || value === 'dark' || value === 'system') return value;
    const legacy = window.localStorage.getItem('hrm.theme');
    if (legacy === 'light' || legacy === 'dark') return legacy;
  } catch { /* storage may be unavailable */ }
  return 'system';
}

function effectiveTheme(mode: ThemeMode): Theme {
  return mode === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : mode === 'system' ? 'light' : mode;
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [mode, setModeState] = useState<ThemeMode>('system');
  const [theme, setThemeState] = useState<Theme>('light');
  const [accentColor, setAccentColor] = useState<AppearanceColor>('orange');
  const [sidebarSize, setSidebarSize] = useState<SidebarSize>('standard');
  const [fontFamily, setFontFamily] = useState<FontFamily>('Inter');
  const [mounted, setMounted] = useState(false);

  const applyTheme = useCallback((nextMode: ThemeMode) => {
    const next = effectiveTheme(nextMode);
    setThemeState(next);
    document.documentElement.classList.remove('light', 'dark', 'system');
    document.documentElement.classList.add(next);
    document.documentElement.style.colorScheme = next;
  }, []);

  useEffect(() => {
    const initial = storedMode();
    const accent = window.localStorage.getItem('hrm-accent-color') as AppearanceColor | null;
    const sidebar = window.localStorage.getItem('hrm-sidebar-size');
    const font = window.localStorage.getItem('hrm-font-family');
    setModeState(initial);
    if (accent && accent in appearanceColors) setAccentColor(accent);
    if (sidebar === 'compact' || sidebar === 'standard' || sidebar === 'wide') setSidebarSize(sidebar);
    if (font === 'Inter' || font === 'Arial' || font === 'Georgia' || font === 'Roboto') setFontFamily(font);
    applyTheme(initial);
    setMounted(true);
  }, [applyTheme]);

  useEffect(() => {
    if (!mounted) return;
    try {
      window.localStorage.setItem(MODE_KEY, mode);
      window.localStorage.setItem('hrm.theme', theme);
      window.localStorage.setItem('hrm-accent-color', accentColor);
      window.localStorage.setItem('hrm-sidebar-size', sidebarSize);
      window.localStorage.setItem('hrm-font-family', fontFamily);
    } catch { /* preferences remain active for this session */ }
    document.documentElement.style.setProperty('--primary', appearanceColors[accentColor]);
    document.documentElement.style.setProperty('--accent', appearanceColors[accentColor]);
    document.documentElement.style.setProperty('--chart-orange', appearanceColors[accentColor]);
    document.documentElement.style.setProperty('--sidebar-expanded-width', sidebarSize === 'compact' ? '13rem' : sidebarSize === 'wide' ? '19rem' : '16rem');
    const fonts: Record<FontFamily, string> = { Inter: 'Inter, ui-sans-serif, system-ui, sans-serif', Arial: 'Arial, sans-serif', Georgia: 'Georgia, serif', Roboto: 'Roboto, Arial, sans-serif' };
    document.documentElement.style.setProperty('--font-sans', fonts[fontFamily]);
  }, [accentColor, fontFamily, mode, mounted, sidebarSize, theme]);

  useEffect(() => {
    if (!mounted || mode !== 'system') return;
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const update = () => applyTheme('system');
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, [applyTheme, mode, mounted]);

  const setMode = useCallback((next: ThemeMode) => { setModeState(next); applyTheme(next); }, [applyTheme]);
  const setTheme = useCallback((next: Theme) => setMode(next), [setMode]);
  const toggleTheme = useCallback(() => setTheme(theme === 'dark' ? 'light' : 'dark'), [setTheme, theme]);

  return <ThemeContext.Provider value={{ theme, mode, setTheme, setMode, toggleTheme, accentColor, setAccentColor, sidebarSize, setSidebarSize, fontFamily, setFontFamily }}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used within ThemeProvider');
  return ctx;
}
