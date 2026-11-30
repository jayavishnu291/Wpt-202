/**
 * src/ui/theme/colors.ts
 *
 * Theme color tokens and hooks from PRD 8.1 and the W2 design pack.
 * All text/background pairs maintain >= 4.5:1 contrast (AX-02).
 */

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
  const mode: ThemeMode = modeOverride ?? (scheme === 'dark' ? 'night' : 'day');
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

// Additive golf/navigation-compatible color exports. Values are identical to
// origin/golf/navigation:src/ui/theme/colors.ts; the local G5 aliases above are
// preserved so existing canvases/tests keep working unchanged.
export type ThemeColors = {
  background: string;
  surface: string;
  card: string;
  text: string;
  mutedText: string;
  textSecondary: string;
  accent: string;
  accentPressed: string;
  onAccent: string;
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

const dayPalette = colors.day;
const nightPalette = colors.night;

export const dayColors: ThemeColors = {
  background: dayPalette.bg,
  surface: dayPalette.surface,
  card: dayPalette.surface,
  text: dayPalette.text,
  mutedText: dayPalette.textSecondary,
  textSecondary: dayPalette.textSecondary,
  accent: dayPalette.accent,
  accentPressed: '#285A30',
  onAccent: dayPalette.onAccent,
  border: dayPalette.border,
  danger: dayPalette.danger,
  warningBackground: dayPalette.warningBg,
  warnBg: dayPalette.warningBg,
  bannerBackground: dayPalette.warningBg,
  warningText: dayPalette.warningText,
  warnText: dayPalette.warningText,
  controlOff: '#7F8491',
  overlay: 'rgba(30, 36, 48, 0.45)',
  disabledBackground: dayPalette.disabledBg,
  disabledBg: dayPalette.disabledBg,
  disabledText: dayPalette.disabledText,
};

export const nightColors: ThemeColors = {
  background: nightPalette.bg,
  surface: nightPalette.surface,
  card: nightPalette.surface,
  text: nightPalette.text,
  mutedText: nightPalette.textSecondary,
  textSecondary: nightPalette.textSecondary,
  accent: nightPalette.accent,
  accentPressed: '#D4B545',
  onAccent: nightPalette.onAccent,
  border: nightPalette.border,
  danger: nightPalette.danger,
  warningBackground: nightPalette.warningBg,
  warnBg: nightPalette.warningBg,
  bannerBackground: nightPalette.warningBg,
  warningText: nightPalette.warningText,
  warnText: nightPalette.warningText,
  controlOff: '#6B7390',
  overlay: 'rgba(0, 0, 0, 0.6)',
  disabledBackground: nightPalette.disabledBg,
  disabledBg: nightPalette.disabledBg,
  disabledText: nightPalette.disabledText,
};

export const themeColors: Record<ThemeMode, ThemeColors> = {
  day: dayColors,
  night: nightColors,
};
