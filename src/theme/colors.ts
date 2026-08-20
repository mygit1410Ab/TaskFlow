export type ThemeName = 'light' | 'dark';

export interface ThemeColors {
  bg: string;
  surface: string;
  surface2: string;
  chrome: string;
  ink: string;
  muted: string;
  line: string;
  line2: string;
  accent: string;
  accentInk: string;
  priorityHigh: string;
  priorityMedium: string;
  priorityLow: string;
}

export const lightColors: ThemeColors = {
  bg: '#F1EDE4',
  surface: '#FFFFFF',
  surface2: '#F7F4EC',
  chrome: '#FBF9F4',
  ink: '#17160F',
  muted: '#6E6A5D',
  line: 'rgba(23,22,15,0.11)',
  line2: 'rgba(23,22,15,0.06)',
  accent: '#2F5D50',
  accentInk: '#FFFFFF',
  priorityHigh: '#B8412A',
  priorityMedium: '#B5851B',
  priorityLow: '#4A7C6F',
};

export const darkColors: ThemeColors = {
  bg: '#100F0C',
  surface: '#1B1A16',
  surface2: '#232219',
  chrome: '#15140F',
  ink: '#F3F0E6',
  muted: '#989385',
  line: 'rgba(243,240,230,0.13)',
  line2: 'rgba(243,240,230,0.07)',
  accent: '#7FBCA8',
  accentInk: '#0F1A16',
  priorityHigh: '#E4795E',
  priorityMedium: '#E0B052',
  priorityLow: '#8CC3B3',
};

export function colorsFor(theme: ThemeName): ThemeColors {
  return theme === 'dark' ? darkColors : lightColors;
}

export function priorityColor(colors: ThemeColors, priority: 'High' | 'Medium' | 'Low'): string {
  if (priority === 'High') return colors.priorityHigh;
  if (priority === 'Medium') return colors.priorityMedium;
  return colors.priorityLow;
}
