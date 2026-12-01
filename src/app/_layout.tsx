
import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  AppState,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { shouldUseNightTheme } from '../domain/time';
import { getDatabase, getSettings } from '../services/data';
import { t } from '../text/t';
import { ThemeProvider, dayColors, useAppFonts } from '../ui/theme';
import type { ThemeMode } from '../ui/theme';

const DEFAULT_BEDTIME = { hours: 23, minutes: 0 };

function parseBedtime(value: string | undefined): { hours: number; minutes: number } {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(value ?? '');
  return match
    ? { hours: Number(match[1]), minutes: Number(match[2]) }
    : DEFAULT_BEDTIME;
}

export default function RootLayout() {
  const [ready, setReady] = useState(false);
  const [error, setError] = useState(false);
  const [bedtime, setBedtime] = useState(DEFAULT_BEDTIME);
  const [now, setNow] = useState(() => new Date());
  const [fontsLoaded, fontError] = useAppFonts();

  useEffect(() => {
    if (fontError) {
      // Fall back to platform fonts instead of leaving the app blank.
      console.warn('Nunito font loading failed:', fontError);
    }
  }, [fontError]);

  useEffect(() => {
    let mounted = true;

    getDatabase()
      .then(async () => {
        try {
          const settings = await getSettings();
          if (mounted) {
            setBedtime(parseBedtime(settings.bedtime));
          }
        } catch {
          // Theme falls back to the default bedtime when settings are unavailable.
        }

        if (mounted) {
          setReady(true);
        }
      })
      .catch((err: unknown) => {
        console.error('Database initialization failed:', err);

        if (mounted) {
          setError(true);
        }
      });

    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    const refreshNow = () => setNow(new Date());
    const intervalId = setInterval(refreshNow, 60_000);
    const subscription = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') {
        refreshNow();
      }
    });

    return () => {
      clearInterval(intervalId);
      subscription.remove();
    };
  }, []);

  const mode: ThemeMode = useMemo(
    () =>
      shouldUseNightTheme(now, bedtime.hours, bedtime.minutes)
        ? 'night'
        : 'day',
    [now, bedtime.hours, bedtime.minutes],
  );

  if (error) {
    return (
      <View style={styles.container}>
        <Text>{t('common.databaseInitFailed')}</Text>
      </View>
    );
  }

  if (!ready || (!fontsLoaded && !fontError)) {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  return (
    <ThemeProvider mode={mode}>
      <StatusBar style={mode === 'night' ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="onboarding" />
        <Stack.Screen name="focus" />
        <Stack.Screen name="dev" />
      </Stack>
    </ThemeProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: dayColors.background,
  },
});
