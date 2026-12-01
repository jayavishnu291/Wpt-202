import { useColorScheme } from 'react-native';
import { colors, ColorTheme, ThemeMode } from './tokens';

export { colors, ColorTheme, ThemeMode };

export interface ThemeState {
  colors: ColorTheme;
  mode: ThemeMode;
  isNight: boolean;
}

export function getThemeColors(mode: ThemeMode = 'day'): ColorTheme {
  return colors[mode];
}

export function useTheme(modeOverride?: ThemeMode): ThemeState {
  const scheme = useColorScheme();
  const mode: ThemeMode =
    modeOverride ?? (scheme === 'dark' ? 'night' : 'day');

  return {
    colors: colors[mode],
    mode,
    isNight: mode === 'night',
  };
}

export function useDayTheme(): ThemeState {
  return useTheme('day');
}

export function useThemeColors(modeOverride?: ThemeMode): ColorTheme {
  return useTheme(modeOverride).colors;
}

/** Backward-compatible Golf theme shape used by G1/G4 and navigation screens. */
export type ThemeColors = {
  background: string;
  surface: string;
  card: string;
  cardBg: string;
  cardBorder: string;
  text: string;
  textSoft: string;
  mutedText: string;
  textSecondary: string;
  accent: string;
  accentPressed: string;
  accentMuted: string;
  onAccent: string;
  primaryButtonBg: string;
  primaryButtonText: string;
  secondaryButtonBg: string;
  secondaryButtonBorder: string;
  secondaryButtonText: string;
  starGold: string;
  flowerStem: string;
  flowerLeaf: string;
  flowerSeed: string;
  flowerBud: string;
  faintStarOpacity: number;
  border: string;
  danger: string;
  warningBackground: string;
  warnBg: string;
  bannerBackground: string;
  warningText: string;
  warnText: string;
  controlOff: string;
  overlay: string;
  disabledBackground: string;
  disabledBg: string;
  disabledText: string;
};

function createLegacyTheme(palette: ColorTheme): ThemeColors {
  return {
    background: palette.bg,
    surface: palette.surface,
    card: palette.surface,
    cardBg: palette.surface,
    cardBorder: palette.border,
    text: palette.text,
    textSoft: palette.textSecondary,
    mutedText: palette.textSecondary,
    textSecondary: palette.textSecondary,
    accent: palette.accent,
    accentPressed: palette.accentPressed,
    accentMuted: palette.accentMuted,
    onAccent: palette.onAccent,
    primaryButtonBg: palette.accent,
    primaryButtonText: palette.onAccent,
    secondaryButtonBg: palette.surface,
    secondaryButtonBorder: palette.accent,
    secondaryButtonText: palette.accent,
    starGold: palette.starGold,
    flowerStem: palette.flowerStem,
    flowerLeaf: palette.flowerLeaf,
    flowerSeed: palette.flowerSeed,
    flowerBud: palette.flowerBud,
    faintStarOpacity: 0.4,
    border: palette.border,
    danger: palette.danger,
    warningBackground: palette.warningBg,
    warnBg: palette.warningBg,
    bannerBackground: palette.warningBg,
    warningText: palette.warningText,
    warnText: palette.warningText,
    controlOff: palette.controlOff,
    overlay: palette.overlay,
    disabledBackground: palette.disabledBg,
    disabledBg: palette.disabledBg,
    disabledText: palette.disabledText,
  };
}

export const dayColors: ThemeColors = createLegacyTheme(colors.day);
export const nightColors: ThemeColors = createLegacyTheme(colors.night);

export const themeColors: Record<ThemeMode, ThemeColors> = {
  day: dayColors,
  night: nightColors,
};

export function getTheme(isNight: boolean): ThemeColors {
  return isNight ? nightColors : dayColors;
}