export const colors = {
  brand: {
    primary: '#4D26E0',
    scale: {
      50: '#F1EDFF',
      100: '#E2D7FF',
      200: '#C5B2FF',
      300: '#A488FF',
      400: '#7E59FF',
      500: '#4D26E0',
      600: '#3E1BC6',
      700: '#3013A4',
      800: '#230B82',
      900: '#15055C',
    },
    lavender: '#C5B2FF',
    lavenderSoft: '#F1EDFF',
  },
  accent: {
    amber: '#FF9F1C',
    amberBg: '#FFF6E8',
    coral: '#FF5A5F',
    coralBg: '#FFECEC',
    emerald: '#10B981',
    emeraldBg: '#ECFDF5',
    sky: '#0EA5E9',
    skyBg: '#E0F2FE',
  },
  surface: {
    card: '#FFFFFF',
    bg: '#FBFAFC',
    soft: '#F1F5F9',
  },
  text: {
    primary: '#0F172A',
    body: '#334155',
    secondary: '#64748B',
    inverse: '#FFFFFF',
  },
  border: {
    subtle: '#E2E8F0',
    strong: '#CBD5E1',
  },
  status: {
    success: '#10B981',
    successText: '#047857',
    successBg: '#ECFDF5',
    warning: '#F59E0B',
    warningText: '#B45309',
    warningBorder: '#D97706',
    warningBg: '#FFFBEB',
    error: '#EF4444',
    errorText: '#B91C1C',
    errorBg: '#FEF2F2',
    info: '#2563EB',
    infoBg: '#EFF6FF',
  },
} as const;

export const fonts = {
  regular: 'Cairo_400Regular',
  semibold: 'Cairo_600SemiBold',
  bold: 'Cairo_700Bold',
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
} as const;

export const radii = {
  chip: 8,
  input: 12,
  card: 16,
  container: 20,
  sheet: 24,
  full: 9999,
} as const;

export const typography = {
  pageTitle: { fontSize: 28, lineHeight: 34, fontWeight: '700' as const },
  largeSection: { fontSize: 22, lineHeight: 28, fontWeight: '700' as const },
  section: { fontSize: 19, lineHeight: 24, fontWeight: '600' as const },
  cardTitle: { fontSize: 17, lineHeight: 22, fontWeight: '600' as const },
  body: { fontSize: 15, lineHeight: 22, fontWeight: '400' as const },
  bodyMedium: { fontSize: 15, lineHeight: 22, fontWeight: '500' as const },
  support: { fontSize: 13, lineHeight: 18, fontWeight: '400' as const },
  supportMedium: { fontSize: 13, lineHeight: 18, fontWeight: '500' as const },
  chip: { fontSize: 12, lineHeight: 16, fontWeight: '500' as const },
} as const;

export const shadows = {
  card: {
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
  },
} as const;

export const layout = {
  minTouchTarget: 44,
  mobileFrameMaxWidth: 390,
  bottomNavHeight: 68,
} as const;
