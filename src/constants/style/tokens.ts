import {BLACK, DESTRUCTIVE, GRAY, MAIN, WHITE} from './color';

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  page: 20,
  xl: 24,
  xxl: 32,
} as const;
export const radius = {sm: 6, control: 10, panel: 16} as const;
export const typography = {
  caption: 12,
  label: 13,
  body: 16,
  secondary: 14,
  section: 18,
  title: 24,
} as const;
export const control = {
  height: 48,
  icon: 24,
  touch: 44,
  multiline: 140,
} as const;
export const colors = {
  text: BLACK,
  muted: GRAY.DARK,
  surface: WHITE,
  background: GRAY.BACKGROUND,
  border: GRAY.LIGHT,
  primary: MAIN.DEFAULT,
  danger: DESTRUCTIVE.DARK,
  backdrop: 'rgba(0,0,0,0.4)',
} as const;
