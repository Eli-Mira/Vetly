export const colors = {
  brand: {
    primary: '#4D2BCF',
    lavender: '#CEBFFF',
    lavenderSoft: '#F3EEFF',
  },
  surface: {
    card: '#FFFFFF',
    bg: '#F8F7FC',
  },
  text: {
    primary: '#211B32',
    secondary: '#777386',
    inverse: '#FFFFFF',
  },
  border: {
    subtle: '#EBE8F3',
  },
  status: {
    success: '#20A675',
    successBg: '#EAF8F2',
    warning: '#F2A64B',
    warningBg: '#FEF6EB',
    error: '#E34D59',
    errorBg: '#FDEEEF',
  },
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
    shadowColor: '#211B32',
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
