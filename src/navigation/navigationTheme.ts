import { DefaultTheme, DarkTheme, Theme } from '@react-navigation/native';
import type { ThemeColors } from '@/theme';

export function buildNavigationTheme(colors: ThemeColors, isDark: boolean): Theme {
  const base = isDark ? DarkTheme : DefaultTheme;
  return {
    ...base,
    colors: {
      ...base.colors,
      primary: colors.accent,
      background: colors.bg,
      card: colors.chrome,
      text: colors.ink,
      border: colors.line,
    },
  };
}
