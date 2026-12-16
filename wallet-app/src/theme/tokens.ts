export type Palette = {
  bg: string;
  surface: string;
  surface2: string;
  line: string;
  fg: string;
  fgMuted: string;
  brand: string;
  mark: string;
  onMark: string;
  onMarkMuted: string;
  onMarkSoft: string;
  accent: string;
  accentStrong: string;
  accentSoft: string;
  onAccent: string;
  success: string;
  successSoft: string;
  onSuccess: string;
  warning: string;
  warningSoft: string;
  danger: string;
  dangerSoft: string;
  onDanger: string;
  overlay: string;
  scanner: string;
  onScanner: string;
  coin: string;
  coinInk: string;
  chart: string;
  heroBase: string;
  heroScrim: string;
  onHeroFaint: string;
};

export const lightPalette: Palette = {
  bg: '#f5f7fa',
  surface: '#ffffff',
  surface2: '#f0f3f7',
  line: '#e6eaf0',
  fg: '#0b1b33',
  fgMuted: '#5b6b7f',
  brand: '#002e6e',
  mark: '#002e6e',
  onMark: '#ffffff',
  onMarkMuted: 'rgba(255, 255, 255, 0.72)',
  onMarkSoft: 'rgba(255, 255, 255, 0.14)',
  accent: '#00b9f1',
  accentStrong: '#0099cc',
  accentSoft: '#e6f8fe',
  onAccent: '#ffffff',
  success: '#12a150',
  successSoft: '#e7f6ee',
  onSuccess: '#ffffff',
  warning: '#b54708',
  warningSoft: '#fef4e6',
  danger: '#d92d20',
  dangerSoft: '#fdecea',
  onDanger: '#ffffff',
  overlay: 'rgba(11, 27, 51, 0.32)',
  scanner: '#0b1b33',
  onScanner: '#ffffff',
  coin: '#f5b301',
  coinInk: '#8a5a00',
  chart: '#99e1f7',
  heroBase: '#0d1c45',
  heroScrim: 'rgba(4, 10, 32, 0.34)',
  onHeroFaint: 'rgba(255, 255, 255, 0.42)',
};

export const darkPalette: Palette = {
  bg: '#0a0f17',
  surface: '#111823',
  surface2: '#18212e',
  line: '#222c3a',
  fg: '#e8edf4',
  fgMuted: '#8a97a8',
  brand: '#e8edf4',
  mark: '#0b4aa2',
  onMark: '#ffffff',
  onMarkMuted: 'rgba(255, 255, 255, 0.72)',
  onMarkSoft: 'rgba(255, 255, 255, 0.14)',
  accent: '#22c3f5',
  accentStrong: '#5ad3f8',
  accentSoft: '#0d2a38',
  onAccent: '#04121c',
  success: '#3ccb7f',
  successSoft: '#0e2a1c',
  onSuccess: '#04140b',
  warning: '#f5a524',
  warningSoft: '#2c2010',
  danger: '#f97066',
  dangerSoft: '#331815',
  onDanger: '#1a0705',
  overlay: 'rgba(0, 0, 0, 0.55)',
  scanner: '#05080d',
  onScanner: '#ffffff',
  coin: '#f7c33c',
  coinInk: '#6b4500',
  chart: '#1d6f8c',
  heroBase: '#0a1533',
  heroScrim: 'rgba(0, 0, 0, 0.4)',
  onHeroFaint: 'rgba(255, 255, 255, 0.42)',
};

export const space = {
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
} as const;

export const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  sheet: 24,
  pill: 999,
} as const;

export const fontFamily = {
  regular: 'Inter-Regular',
  medium: 'Inter-Medium',
  semibold: 'Inter-SemiBold',
  bold: 'Inter-Bold',
} as const;

export const type = {
  display: { fontSize: 48, lineHeight: 56, fontFamily: fontFamily.bold },
  amount: { fontSize: 32, lineHeight: 40, fontFamily: fontFamily.bold },
  title: { fontSize: 24, lineHeight: 30, fontFamily: fontFamily.bold },
  heading: { fontSize: 18, lineHeight: 24, fontFamily: fontFamily.semibold },
  headline: { fontSize: 17, lineHeight: 22, fontFamily: fontFamily.semibold },
  body: { fontSize: 15, lineHeight: 22, fontFamily: fontFamily.regular },
  bodyStrong: { fontSize: 15, lineHeight: 22, fontFamily: fontFamily.medium },
  label: { fontSize: 14, lineHeight: 20, fontFamily: fontFamily.semibold },
  caption: { fontSize: 13, lineHeight: 18, fontFamily: fontFamily.regular },
  captionStrong: { fontSize: 13, lineHeight: 18, fontFamily: fontFamily.medium },
  micro: { fontSize: 11, lineHeight: 14, fontFamily: fontFamily.medium },
  key: { fontSize: 24, lineHeight: 30, fontFamily: fontFamily.medium },
} as const;

export type TypeVariant = keyof typeof type;

export const size = {
  control: 52,
  key: 56,
  avatar: 40,
  avatarLarge: 48,
  icon: 24,
  iconSmall: 20,
  pinDot: 16,
  tabBar: 56,
} as const;

export const motion = {
  press: { damping: 18, stiffness: 420, mass: 0.6 },
  settle: { damping: 18, stiffness: 190, mass: 0.8 },
  pop: { damping: 11, stiffness: 240, mass: 0.7 },
  stagger: 60,
  enter: 320,
  countUp: 700,
} as const;
