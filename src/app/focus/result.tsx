/**
 * src/app/focus/result.tsx
 *
 * S-13 Focus Result screen.
 * PRD refs: FR-FO-06, FR-FO-09, FR-FO-14, PRD 8.3, 8.4,
 * and W2 design pack section S-13.
 */

import React, { useEffect, useMemo, useRef } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { rules } from '../../../config/rules';
import { t } from '../../text/t';
import { FocusFlowerCanvas } from '../../ui/focus/FocusFlowerCanvas';
import { useTheme, type ThemeColors } from '../../ui/theme';

export default function FocusResultScreen() {
  const { colors: theme, mode } = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);

  const params = useLocalSearchParams<{
    result?: string;
    seed?: string;
    duration?: string;
  }>();

  const isBloom = params.result !== 'bud';
  const seedNumber = Number(params.seed) || 42;
  const durationMinutes =
    Number(params.duration) || rules.focus.presetsMinutes[0];

  // Trigger light haptic once on bloom reveal (PRD 8.4)
  const hapticFiredRef = useRef(false);
  useEffect(() => {
    if (isBloom && !hapticFiredRef.current) {
      hapticFiredRef.current = true;
      try {
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      } catch {
        // Safe fallback in test or unsupported environments
      }
    }
  }, [isBloom]);

  const handleBackToGarden = () => {
    router.replace('/(tabs)');
  };

  const handleStartAnother = () => {
    router.replace('/focus/setup');
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.content}>
        <View style={styles.topSpacer} />

        {/* Soft badge containing Skia flower or bud */}
        <View style={styles.badgeContainer}>
          <FocusFlowerCanvas
            stage={isBloom ? 'bloom' : 'bud'}
            progress={isBloom ? 1.0 : 0.75}
            seed={seedNumber}
            durationMinutes={durationMinutes}
            size={160}
            showRing={false}
            themeMode={mode}
          />
        </View>

        {/* Heading copy */}
        <Text
          accessibilityRole="header"
          style={styles.heading}
        >
          {isBloom ? t('focus.resultBloom') : t('focus.resultBud')}
        </Text>

        <View style={styles.grow} />

        {/* Primary button: Back to garden */}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('focus.resultGarden')}
          onPress={handleBackToGarden}
          style={({ pressed }) => [
            styles.primaryButton,
            pressed && styles.buttonPressed,
          ]}
        >
          <Text style={styles.primaryButtonText}>
            {t('focus.resultGarden')}
          </Text>
        </Pressable>

        {/* Bud outcome only: Start another text button */}
        {!isBloom && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('focus.resultAgain')}
            onPress={handleStartAnother}
            style={styles.secondaryButton}
          >
            <Text style={styles.secondaryButtonText}>
              {t('focus.resultAgain')}
            </Text>
          </Pressable>
        )}
      </View>
    </SafeAreaView>
  );
}

function withAlpha(hex: string, alpha: number): string {
  const raw = hex.replace('#', '');
  const full = raw.length === 3 ? raw.split('').map((char) => char + char).join('') : raw;
  const red = parseInt(full.slice(0, 2), 16);
  const green = parseInt(full.slice(2, 4), 16);
  const blue = parseInt(full.slice(4, 6), 16);
  return `rgba(${red}, ${green}, ${blue}, ${alpha})`;
}

function createStyles(theme: ThemeColors) {
  return StyleSheet.create({
    safeArea: {
      flex: 1,
      backgroundColor: theme.background,
    },
    content: {
      flex: 1,
      paddingHorizontal: 20,
      paddingBottom: 24,
      alignItems: 'center',
      justifyContent: 'center',
    },
    topSpacer: {
      height: 48,
    },
    badgeContainer: {
      width: 160,
      height: 160,
      borderRadius: 80,
      backgroundColor: withAlpha(theme.accent, 0.12),
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 24,
    },
    heading: {
      fontSize: 22,
      lineHeight: 28,
      fontWeight: '700',
      color: theme.text,
      textAlign: 'center',
      maxWidth: 320,
    },
    grow: {
      flex: 1,
      minHeight: 40,
    },
    primaryButton: {
      width: '100%',
      height: 52,
      borderRadius: 14,
      backgroundColor: theme.accent,
      alignItems: 'center',
      justifyContent: 'center',
    },
    buttonPressed: {
      opacity: 0.85,
    },
    primaryButtonText: {
      fontSize: 16,
      fontWeight: '700',
      color: theme.onAccent,
    },
    secondaryButton: {
      height: 48,
      alignItems: 'center',
      justifyContent: 'center',
      marginTop: 8,
    },
    secondaryButtonText: {
      fontSize: 16,
      fontWeight: '600',
      color: theme.accent,
    },
  });
}
