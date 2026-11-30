
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { Redirect, Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { t } from '../../../t';
import { DAY_THEME } from '../../ui/theme';
import { getSettings } from '../../services/data';

export default function TabLayout() {
  // FR-ON-11: Onboarding only on first launch.
  const [onboardingDone, setOnboardingDone] = useState<boolean | null>(null);

  useEffect(() => {
    let active = true;

    getSettings()
      .then((settings) => {
        if (active) {
          setOnboardingDone(settings.onboarding_done);
        }
      })
      .catch(() => {
        // Fail safely: don't trap the user on onboarding.
        if (active) {
          setOnboardingDone(true);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  // Wait until settings are loaded.
  if (onboardingDone === null) {
    return (
      <View
        style={{
          flex: 1,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: DAY_THEME.background,
        }}
      >
        <ActivityIndicator size="large" color={DAY_THEME.accent} />
      </View>
    );
  }

  // Show onboarding on first launch only.
  if (!onboardingDone) {
    return <Redirect href="/onboarding" />;
  }

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: '#6C63FF',
        tabBarInactiveTintColor: '#888888',
        tabBarStyle: {
          height: 65,
          paddingTop: 6,
          paddingBottom: 8,
          backgroundColor: '#FFFFFF',
          borderTopColor: '#EEEEEE',
        },
        tabBarLabelStyle: {
          fontSize: 12,
          fontWeight: '500',
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: t('nav.home'),
          tabBarIcon: ({ color, size, focused }) => (
            <Ionicons
              name={focused ? 'home' : 'home-outline'}
              size={size}
              color={focused ? '#6C63FF' : '#888888'}
            />
          ),
        }}
      />

      <Tabs.Screen
        name="history"
        options={{
          title: t('nav.history'),
          tabBarIcon: ({ color, size, focused }) => (
            <Ionicons
              name={focused ? 'time' : 'time-outline'}
              size={size}
              color={focused ? '#6C63FF' : '#888888'}
            />
          ),
        }}
      />

      <Tabs.Screen
        name="alarms"
        options={{
          title: t('nav.alarms'),
          tabBarIcon: ({ color, size, focused }) => (
            <Ionicons
              name={focused ? 'alarm' : 'alarm-outline'}
              size={size}
              color={focused ? '#6C63FF' : '#888888'}
            />
          ),
        }}
      />

      <Tabs.Screen
        name="settings"
        options={{
          title: t('nav.settings'),
          tabBarIcon: ({ color, size, focused }) => (
            <Ionicons
              name={focused ? 'settings' : 'settings-outline'}
              size={size}
              color={focused ? '#6C63FF' : '#888888'}
            />
          ),
        }}
      />
    </Tabs>
  );
}
