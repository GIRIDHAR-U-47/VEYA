import { Platform } from 'react-native';

export const VEYA_COLORS = {
  cream: '#FDF7E7',
  creamSoft: '#FFFDF8',
  creamWarm: '#F8F0DC',
  white: '#FFFFFF',
  teal: '#0D665C',
  tealDark: '#094D45',
  tealLight: '#178276',
  tealSoft: '#E7F3EE',
  tealSoftBorder: '#C7E0D7',
  ringOuter: '#DCE5DC',
  ringInner: '#B9CEC7',
  border: '#DFD8C2',
  borderSoft: '#EAE2CC',
  ink: '#1C2A39',
  muted: '#5A6B7C',
  success: '#1A6D3B',
  successBg: '#E6F4EC',
  amber: '#D97706',
  amberBg: '#FEF3C7',
  rose: '#DC2626',
  roseDark: '#991B1B',
  roseBg: '#FCECEC',
  roseBorder: '#F5CFCF',
  greetingBg: '#F6EED9',
  pinkAccent: '#E15B78',
  textPrimary: '#1C2A39',
  textSecondary: '#5A6B7C',
  textMuted: '#7C8B99',
  danger: '#DC2626',
  dangerSoft: '#FCECEC',
  dangerBorder: '#F5CFCF',
  mintSoft: '#E7F3EE',
  mintBorder: '#C7E0D7',
} as const;

export const VEYA_SHADOWS = {
  soft: Platform.select({
    ios: {
      shadowColor: '#1C2A39',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.05,
      shadowRadius: 6,
    },
    android: { elevation: 2 },
    default: {
      shadowColor: '#1C2A39',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.05,
      shadowRadius: 6,
    },
  }),
  card: Platform.select({
    ios: {
      shadowColor: '#1C2A39',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.06,
      shadowRadius: 12,
    },
    android: {
      elevation: 3,
    },
    default: {
      shadowColor: '#1C2A39',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.06,
      shadowRadius: 12,
    },
  }),
  orb: Platform.select({
    ios: {
      shadowColor: '#0D665C',
      shadowOffset: { width: 0, height: 10 },
      shadowOpacity: 0.28,
      shadowRadius: 20,
    },
    android: {
      elevation: 8,
    },
    default: {
      shadowColor: '#0D665C',
      shadowOffset: { width: 0, height: 10 },
      shadowOpacity: 0.28,
      shadowRadius: 20,
    },
  }),
  floating: Platform.select({
    ios: {
      shadowColor: '#1C2A39',
      shadowOffset: { width: 0, height: -4 },
      shadowOpacity: 0.08,
      shadowRadius: 16,
    },
    android: {
      elevation: 10,
    },
    default: {
      shadowColor: '#1C2A39',
      shadowOffset: { width: 0, height: -4 },
      shadowOpacity: 0.08,
      shadowRadius: 16,
    },
  }),
};
