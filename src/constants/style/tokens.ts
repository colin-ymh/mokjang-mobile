import {BLACK, DESTRUCTIVE, GRAY, GREEN, MAIN, WHITE} from './color';

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  page: 20,
  xl: 24,
  xxl: 32,
} as const;
export const adaptive = {
  navigationMin: 600,
  splitMin: 760,
  rail: 92,
  windowControls: 64,
  listMin: 272,
  listMax: 334,
  content: 840,
  form: 640,
  picker: 600,
  auth: 480,
  sheet: 520,
  dialog: 440,
} as const;

export const radius = {
  sm: 6,
  control: 10,
  panel: 16,
  grouped: 18,
  sheet: 26,
} as const;
export const typography = {
  caption: 12,
  label: 13,
  body: 16,
  secondary: 14,
  section: 18,
  title: 24,
  detailTitle: 32,
  sheetTitle: 26,
} as const;
export const control = {
  height: 48,
  icon: 24,
  touch: 44,
  multiline: 140,
  settingsRow: 58,
  settingsDetailRow: 66,
  settingsField: 50,
} as const;
export const colors = {
  text: BLACK,
  muted: GRAY.DARK,
  surface: WHITE,
  background: GRAY.BACKGROUND,
  groupedBackground: '#F4F4F4',
  summary: MAIN.EXTRA_LIGHT,
  accentText: MAIN.DARK,
  border: GRAY.LIGHT,
  skeleton: GRAY.LIGHT,
  primary: MAIN.DEFAULT,
  danger: DESTRUCTIVE.DARK,
  backdrop: 'rgba(0,0,0,0.4)',
} as const;

export const feedback = {
  success: {
    background: GREEN.EXTRA_LIGHT,
    border: GREEN.LIGHT,
    icon: GREEN.DARK,
  },
  error: {
    background: DESTRUCTIVE.EXTRA_LIGHT,
    border: DESTRUCTIVE.LIGHT,
    icon: DESTRUCTIVE.DARK,
  },
} as const;
