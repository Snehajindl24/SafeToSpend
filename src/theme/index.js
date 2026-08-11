// ─────────────────────────────────────────────────────────────────────────────
// Design tokens — Netflix-inspired warm dark editorial.
// Deep warm ink bg, cream text, saturated pastel accent cards.
// Serif hero numbers, sans-serif for everything else.
// ─────────────────────────────────────────────────────────────────────────────

export const colors = {
  // Foundation — deep warm dark, not cold black
  bg: '#12100E',              // main background — warm charcoal
  bgElevated: '#1C1916',      // cards on bg
  bgHigh: '#26221D',          // cards on cards, modals
  surface: '#2E2924',         // subtle inset surfaces
  hairline: 'rgba(245, 241, 234, 0.08)',  // borders — barely-there on dark
  hairlineStrong: 'rgba(245, 241, 234, 0.16)',

  // Text — cream on dark
  ink: '#F5F1EA',             // primary text — warm cream
  inkSoft: '#B8B0A3',         // secondary
  inkMuted: '#7A7368',        // tertiary / disabled
  inkFaint: '#4A453D',        // hairline text / dividers

  // Pastel accent cards — saturated for dark bg
  sage: '#8FB37A',            // safe/positive — vibrant on dark
  sageDeep: '#4A6B3A',
  sageSoft: 'rgba(143, 179, 122, 0.15)',   // card bg tint

  coral: '#E88A72',           // warning/tight
  coralDeep: '#B85A44',
  coralSoft: 'rgba(232, 138, 114, 0.15)',

  butter: '#E8C46B',          // goal/highlight
  butterDeep: '#A88530',
  butterSoft: 'rgba(232, 196, 107, 0.15)',

  lavender: '#B8A8D4',        // trip/special
  lavenderDeep: '#6B5B8A',
  lavenderSoft: 'rgba(184, 168, 212, 0.15)',

  sky: '#8AB8D4',             // info/neutral
  skyDeep: '#3D6B7D',
  skySoft: 'rgba(138, 184, 212, 0.15)',

  // Semantic
  success: '#8FB37A',
  warning: '#E8C46B',
  danger: '#E88A72',

  // Interactive
  primary: '#F5F1EA',         // primary CTA — cream on dark
  primaryText: '#12100E',
  pressedOverlay: 'rgba(245, 241, 234, 0.08)',

  // Tab bar
  tabBar: '#1C1916',
  tabBarBorder: 'rgba(245, 241, 234, 0.08)',
  tabActive: '#F5F1EA',
  tabInactive: '#7A7368',
};

// Semantic aliases so old code keeps working during migration
colors.background = colors.bg;
colors.textPrimary = colors.ink;
colors.textSecondary = colors.inkSoft;
colors.textMuted = colors.inkMuted;
colors.textInverse = colors.primaryText;
colors.border = colors.hairline;
colors.borderStrong = colors.hairlineStrong;
colors.cardBackground = colors.bgElevated;
colors.cardBorder = colors.hairline;
colors.accent = colors.butter;
colors.accentLight = colors.butterSoft;
colors.safe = colors.sage;
colors.safeLight = colors.sageSoft;
colors.warningLight = colors.butterSoft;
colors.dangerLight = colors.coralSoft;
colors.info = colors.sky;
colors.infoLight = colors.skySoft;
colors.surfaceAlt = colors.surface;
colors.primaryMuted = colors.inkSoft;
colors.progressTrack = colors.hairline;
colors.progressFill = colors.ink;
colors.progressWarning = colors.butter;
colors.progressDanger = colors.coral;
colors.toastBg = colors.bgHigh;
colors.toastText = colors.ink;
colors.toastAction = colors.butter;
colors.flexible = colors.sky;
colors.fixed = colors.lavender;
colors.goal = colors.sage;
colors.cash = colors.butter;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
  xxxl: 72,
};

export const radius = {
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 40,
  full: 999,
};

export const typography = {
  xs: 11,
  sm: 13,
  md: 15,
  lg: 18,
  xl: 24,
  xxl: 36,
  xxxl: 56,
  hero: 72,

  regular: '400',
  medium: '500',
  semibold: '600',
  bold: '700',
  black: '900',

  serif: 'Fraunces_600SemiBold',
  serifBold: 'Fraunces_700Bold',
  serifBlack: 'Fraunces_900Black',
  sans: 'Inter_400Regular',
  sansMedium: 'Inter_500Medium',
  sansSemibold: 'Inter_600SemiBold',
  sansBold: 'Inter_700Bold',
};

export const shadows = {
  none: {},
  sm: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.24,
    shadowRadius: 8,
    elevation: 2,
  },
  md: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.32,
    shadowRadius: 20,
    elevation: 6,
  },
  lg: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 16 },
    shadowOpacity: 0.4,
    shadowRadius: 32,
    elevation: 12,
  },
  glow: (color) => ({
    shadowColor: color,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.4,
    shadowRadius: 24,
    elevation: 8,
  }),
};

export const motion = {
  springGentle: { damping: 20, stiffness: 180, mass: 1 },
  springBouncy: { damping: 12, stiffness: 200, mass: 1 },
  springSnappy: { damping: 24, stiffness: 300, mass: 0.8 },
  duration: {
    fast: 200,
    base: 320,
    slow: 500,
  },
};

// Status → color mapping. Used across app so status color is consistent.
export function getStatusAccent(state) {
  switch (state) {
    case 'safe':
      return {
        color: colors.sage,
        deep: colors.sageDeep,
        soft: colors.sageSoft,
        label: 'You have room today',
      };
    case 'caution':
      return {
        color: colors.butter,
        deep: colors.butterDeep,
        soft: colors.butterSoft,
        label: 'Tread lightly today',
      };
    case 'tight':
      return {
        color: colors.coral,
        deep: colors.coralDeep,
        soft: colors.coralSoft,
        label: 'Hold back today',
      };
    default:
      return {
        color: colors.sage,
        deep: colors.sageDeep,
        soft: colors.sageSoft,
        label: 'You have room today',
      };
  }
}