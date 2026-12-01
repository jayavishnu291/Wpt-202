import { configureAlarmEngine } from '../services/alarmEngine';
import { reconcileNativeAlarms } from '../services/alarmSchedule';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { getDatabase } from '../services/data';
import { t } from '../text/t';
import { ThemeProvider } from '../ui/theme';

export default function RootLayout() {
  const [ready, setReady] = useState(false);
  const [error, setError] = useState(false);

  useEffect(() => {
    let mounted = true;

    getDatabase()
      .then(async () => {
  try {
    configureAlarmEngine();
    await reconcileNativeAlarms();
  } catch (err) {
    console.error('Alarm recovery sync failed:', err);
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

  if (error) {
    return (
      <View style={styles.container}>
        <Text>{t('common.databaseInitFailed')}</Text>
      </View>
    );
  }

  if (!ready) {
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
});
