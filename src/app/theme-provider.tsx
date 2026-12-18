'use client';

// Compatibility exports keep existing settings imports on the single provider
// mounted by the root layout instead of creating a second, inactive context.
export {
  ThemeProvider,
  useTheme,
  appearanceColors,
  type AppearanceColor,
  type ThemeMode,
  type SidebarSize,
  type FontFamily,
} from '@/components/providers/ThemeProvider';
