/**
 * src/ui/theme/tokens.ts
 *
 * Theme color tokens from PRD 8.1 and the W2 design pack.
 * All text/background pairs maintain >= 4.5:1 contrast (AX-02).
 * Pure data object: no React / React Native imports.
 */

export const colors = {
  day: {
    bg: '#F7F5EF',
    surface: '#FFFFFF',
    border: '#E7E4DC',
    text: '#1E2430', // text-ok: theme color token
    textSecondary: '#55606E',
    accent: '#3A7D44',
    onAccent: '#FFFFFF',
    danger: '#B3261E',
    warningBg: '#FFF4D6',
    warningText: '#6B4E00',
    disabledBg: '#E7E4DC',
    disabledText: '#4B5563',
    accentMuted: 'rgba(58, 125, 68, 0.12)',
    accentPressed: '#285A30',
    starGold: '#F5D76E',
    controlOff: '#7F8491',
    overlay: 'rgba(30, 36, 48, 0.45)',
    // Focus flower illustration tokens. Kept identical in Day and Night so the
    // existing flower appearance is preserved in both themes.
    flowerStem: '#4E8A4F',
    flowerLeaf: '#6BA35C',
    flowerSeed: '#8A6A4F',
    flowerBud: '#7FB26E',
  },
  night: {
    bg: '#0B1020',
    surface: '#161C30',
    border: '#232A40',
    text: '#E8ECF5', // text-ok: theme color token
    textSecondary: '#A8B0C4',
    accent: '#F5D76E',
    onAccent: '#0B1020',
    danger: '#FF8A80',
    warningBg: '#33290A',
    warningText: '#F5D76E',
    disabledBg: '#232A40',
    disabledText: '#98A0B3',
    accentMuted: 'rgba(245, 215, 110, 0.12)',
    accentPressed: '#D4B545',
    starGold: '#F5D76E',
    controlOff: '#6B7390',
    overlay: 'rgba(0, 0, 0, 0.6)',
    // Focus flower illustration tokens. Same values as Day: the Night theme
    // keeps the established flower appearance while surrounding UI adapts.
    flowerStem: '#4E8A4F',
    flowerLeaf: '#6BA35C',
    flowerSeed: '#8A6A4F',
    flowerBud: '#7FB26E',
  },
} as const;

export type ThemeMode = 'day' | 'night';

export type ColorTheme = {
  readonly [K in keyof typeof colors.day]: string;
};

// Shared golf/navigation layout tokens. These are additive and value-identical
// to origin/golf/navigation:src/ui/theme/tokens.ts.
export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  xxxl: 48,
  4: 4,
  8: 8,
  12: 12,
  16: 16,
  24: 24,
  32: 32,
  48: 48,
} as const;

export const radius = {
  sm: 8,
  md: 12,
  button: 14,
  card: 16,
  lg: 16,
  sheet: 24,
  bottomSheet: 24,
  chip: 24,
  pill: 999,
} as const;

export const layout = {
  screenSidePadding: 20,
  screenPadding: 20,
  sectionGap: 24,
  cardPadding: 16,
  buttonRadius: 14,
  cardRadius: 16,
  bottomSheetRadius: 24,
  minTouchTarget: 48,
} as const;

export const minTouchSize = 48;
