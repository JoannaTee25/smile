export const colors = {
  bg: '#121212',
  surface: '#181818',
  surfaceHover: '#282828',
  elevated: '#1F1F1F',
  text: '#FFFFFF',
  textSecondary: '#B3B3B3',
  textMuted: '#727272',
  accentBlue: '#38BDF8',
  accentPurple: '#A78BFA',
  success: '#4ADE80',
  danger: '#F87171',
  warning: '#FBBF24',
  divider: '#2A2A2A',
} as const;

export const accentGradient = [colors.accentBlue, colors.accentPurple] as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
} as const;

export const radius = {
  card: 4,
  sheet: 8,
  lg: 12,
  pill: 999,
} as const;

export const fontSize = {
  caption: 12,
  body: 14,
  bodyL: 16,
  title: 20,
  h2: 24,
  h1: 32,
} as const;

export const theme = {
  colors,
  accentGradient,
  spacing,
  radius,
  fontSize,
} as const;

export type Theme = typeof theme;
