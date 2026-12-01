/**
 * Runtime font loading for the G3 typography tokens.
 *
 * The four faces below are the exact families referenced by
 * `src/ui/theme/typography.ts`. They are bundled by
 * `@expo-google-fonts/nunito`, so no remote download or fake font
 * family names are needed. See Expo SDK 58 `expo-font` docs.
 */
import {
  Nunito_400Regular,
  Nunito_600SemiBold,
  Nunito_700Bold,
  Nunito_800ExtraBold,
  useFonts,
} from '@expo-google-fonts/nunito';

export const appFonts = {
  Nunito_400Regular,
  Nunito_600SemiBold,
  Nunito_700Bold,
  Nunito_800ExtraBold,
};

/** Loads every Nunito face used by the app before screens are rendered. */
export function useAppFonts(): [boolean, Error | null] {
  return useFonts(appFonts);
}
