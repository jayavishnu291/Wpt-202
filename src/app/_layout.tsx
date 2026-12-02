
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Stack, useRootNavigationState, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { getSafeRouteTarget } from '../domain/onboardingGate';
import { configureAlarmEngine } from '../services/alarmEngine';
import { syncAllAlarms } from '../services/alarmScheduling';
import { getDatabase, getSettings } from '../services/data';
import { t } from '../text/t';
import { ThemeProvider } from '../ui/theme';

export default function RootLayout() {
  const router = useRouter();
  const segments = useSegments();
  const rootNavigationState = useRootNavigationState();
  const [ready, setReady] = useState(false);
  const [onboardingDone, setOnboardingDone] = useState<boolean | null>(null);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let mounted = true;

    getDatabase()
      .then(async () => {
        const settings = await getSettings();
        configureAlarmEngine();
        void syncAllAlarms();
        if (mounted) {
          setOnboardingDone(settings.onboarding_done);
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
  }, [attempt]);

  useEffect(() => {
    if (!ready || !rootNavigationState?.key) return;

    let mounted = true;
    getSettings()
      .then((settings) => {
        if (!mounted) return;
        const done = settings.onboarding_done;
        setOnboardingDone(done);

        const target = getSafeRouteTarget(done, segments[0]);
        if (target) router.replace(target);
      })
      .catch((err: unknown) => {
        console.error('Unable to refresh onboarding state:', err);
      });

    return () => {
      mounted = false;
    };
  }, [ready, rootNavigationState?.key, router, segments]);

  if (error) {
    return (
      <View style={styles.container}>
        <Text>{t('common.databaseInitFailed')}</Text>
        <TouchableOpacity
          onPress={() => {
            setError(false);
            setReady(false);
            setOnboardingDone(null);
            setAttempt((current) => current + 1);
          }}
          accessibilityRole="button"
          style={styles.retryButton}
        >
          <Text style={styles.retryText}>{t('common.retry')}</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (!ready || onboardingDone === null) {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  return (
    <ThemeProvider>
      <StatusBar style="dark" />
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
    backgroundColor: '#FFFFFF',
  },
  retryButton: {
    marginTop: 16,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: '#3A7D44',
  },
  retryText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
  },
});
