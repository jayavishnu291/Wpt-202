/**
 * src/app/focus/result.tsx
 *
 * S-13 Focus Result screen.
 * PRD refs: FR-FO-06, FR-FO-09, FR-FO-14, PRD 8.3, 8.4,
 * and W2 design pack section S-13.
 */

import React, { useEffect, useMemo, useRef } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { rules } from '../../../config/rules';
import { completeFocusSession } from '../../services/homeService';
import { t } from '../../text/t';
import {
  AppText,
  PrimaryButton,
  SecondaryButton,
} from '../../ui/components';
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

  // Keep the Home garden in sync with a completed session.
  const homeUpdatedRef = useRef(false);
  useEffect(() => {
    if (isBloom && !homeUpdatedRef.current) {
      homeUpdatedRef.current = true;
      completeFocusSession(durationMinutes);
    }
  }, [durationMinutes, isBloom]);

  const handleBackToGarden = () => {
    router.replace('/(tabs)');
  };

  const handleStartAnother = () => {
    router.replace('/focus/setup');
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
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
        <AppText
          variant="heading"
          accessibilityRole="header"
          style={styles.heading}
        >
          {isBloom ? t('focus.resultBloom') : t('focus.resultBud')}
        </AppText>

        <View style={styles.grow} />

        {/* Primary button: Back to garden */}
        <PrimaryButton
          label={t('focus.resultGarden')}
          accessibilityLabel={t('focus.resultGarden')}
          onPress={handleBackToGarden}
          style={styles.primaryButton}
          testID="focus-result-garden"
        />

        {/* Bud outcome only: Start another text button */}
        {!isBloom && (
          <SecondaryButton
            label={t('focus.resultAgain')}
            accessibilityLabel={t('focus.resultAgain')}
            onPress={handleStartAnother}
            style={styles.secondaryButton}
            testID="focus-result-again"
          />
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function createStyles(theme: ThemeColors) {
  return StyleSheet.create({
    safeArea: {
      flex: 1,
      backgroundColor: theme.background,
    },
    scrollView: {
      flex: 1,
    },
    content: {
      flexGrow: 1,
      paddingHorizontal: 20,
      paddingTop: 48,
      paddingBottom: 24,
      alignItems: 'center',
      justifyContent: 'center',
    },
    topSpacer: {
      height: 8,
    },
    badgeContainer: {
      width: 160,
      height: 160,
      borderRadius: 80,
      backgroundColor: theme.accentMuted,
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
      minHeight: 52,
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
      minHeight: 48,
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
