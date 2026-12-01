/**
 * src/app/focus/running.tsx
 *
 * S-12 Focus in Progress screen.
 * PRD refs: FR-FO-04, FR-FO-05, FR-FO-06, FR-FO-10, FR-FO-12, FR-FO-14, AC-FO-5,
 * PRD 8.3, 8.4, and W2 design pack section S-12.
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AppState,
  BackHandler,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import { rules } from '../../../config/rules';
import {
  DEV_SPEED_MULTIPLIER,
  formatTimeRemaining,
  getFocusStage,
  remainingFocusSeconds,
  SECONDS_PER_MINUTE,
} from '../../domain/focus';
import {
  finishFocusSession,
  toLocalISOString,
  type FocusSessionResult,
} from '../../services/data';
import { t } from '../../text/t';
import {
  AppText,
  PrimaryButton,
  SecondaryButton,
} from '../../ui/components';
import { FocusFlowerCanvas } from '../../ui/focus/FocusFlowerCanvas';
import { useTheme, type ThemeColors } from '../../ui/theme';

export default function FocusRunningScreen() {
  const { colors: theme, mode } = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);

  const params = useLocalSearchParams<{
    duration?: string;
    seed?: string;
    sessionId?: string;
    startAt?: string;
    remaining?: string;
  }>();

  const durationMinutes =
    Number(params.duration) || rules.focus.presetsMinutes[0];
  const seedNumber = Number(params.seed) || 42;
  const sessionId = typeof params.sessionId === 'string' ? params.sessionId : '';
  const totalSeconds = durationMinutes * SECONDS_PER_MINUTE;
  const parsedStartMs = useMemo(() => {
    const parsed = Date.parse(String(params.startAt ?? ''));
    return Number.isFinite(parsed) ? parsed : null;
  }, [params.startAt]);

  const initialRemaining = Number(params.remaining);
  const [remainingSeconds, setRemainingSeconds] = useState<number>(() =>
    Number.isFinite(initialRemaining) && initialRemaining >= 0
      ? Math.min(initialRemaining, totalSeconds)
      : totalSeconds,
  );
  const [passUsed, setPassUsed] = useState<boolean>(false);
  const [showGiveUpDialog, setShowGiveUpDialog] = useState<boolean>(false);
  const [isFastForward, setIsFastForward] = useState<boolean>(false);

  const isFastForwardRef = useRef<boolean>(false);

  useEffect(() => {
    isFastForwardRef.current = isFastForward;
  }, [isFastForward]);

  // Block Android hardware back button (FR-FO-12)
  useEffect(() => {
    const subscription = BackHandler.addEventListener(
      'hardwareBackPress',
      () => true
    );
    return () => subscription.remove();
  }, []);

  // Timer loop with active 60x developer speed-up (FR-FO-14)
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    let lastTime = Date.now();
    timerRef.current = setInterval(() => {
      const now = Date.now();
      const deltaRealSec = (now - lastTime) / 1000;
      lastTime = now;

      const speedMultiplier = isFastForwardRef.current
        ? DEV_SPEED_MULTIPLIER
        : 1;
      const elapsedFocusSec = deltaRealSec * speedMultiplier;

      setRemainingSeconds((prev) => {
        const next = prev - elapsedFocusSec;
        if (next <= 0) {
          if (timerRef.current) clearInterval(timerRef.current);
          return 0;
        }
        return next;
      });
    }, 100);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  // Recalculate from the persisted start time after backgrounding or relaunch.
  useEffect(() => {
    const refreshFromStart = () => {
      setRemainingSeconds(
        parsedStartMs === null
          ? totalSeconds
          : remainingFocusSeconds(parsedStartMs, totalSeconds, Date.now()),
      );
    };
    const subscription = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') {
        refreshFromStart();
      }
    });

    return () => subscription.remove();
  }, [parsedStartMs, totalSeconds]);

  // Persist exactly one outcome, then open S-13.
  const hasFinishedRef = useRef(false);
  const finalizeSession = useCallback(
    async (result: FocusSessionResult) => {
      if (hasFinishedRef.current) {
        return;
      }
      hasFinishedRef.current = true;

      if (timerRef.current) {
        clearInterval(timerRef.current);
      }

      try {
        if (sessionId) {
          await finishFocusSession({
            id: sessionId,
            endAt: toLocalISOString(),
            result,
            passUsed,
          });
        }
      } catch {
        // Navigation must continue even if the final write fails.
      } finally {
        router.replace({
          pathname: '/focus/result',
          params: {
            result,
            seed: String(seedNumber),
            duration: String(durationMinutes),
          },
        });
      }
    },
    [durationMinutes, passUsed, seedNumber, sessionId],
  );

  // Handle completion when remainingSeconds hits 0
  useEffect(() => {
    if (remainingSeconds <= 0) {
      void finalizeSession('bloom');
    }
  }, [finalizeSession, remainingSeconds]);

  const progress =
    totalSeconds > 0
      ? Math.min(1, Math.max(0, (totalSeconds - remainingSeconds) / totalSeconds))
      : 1;

  const stage = getFocusStage(progress);

  // Dev speed-up toggle (FR-FO-14: accelerates countdown timer 60x faster)
  const handleToggleFastForward = () => {
    setIsFastForward((prev) => !prev);
  };

  const handleTakePass = () => {
    // Correction 1: Placeholder with one-time disabled state (AC-FO-5)
    setPassUsed(true);
  };

  const handleGiveUpConfirm = () => {
    setShowGiveUpDialog(false);

    // FR-FO-10: Confirm -> S-13 (bud)
    void finalizeSession('bud');
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* text-ok: dev condition */}
        {typeof __DEV__ !== 'undefined' && __DEV__ && (
          <Pressable
            accessibilityRole="togglebutton"
            accessibilityLabel={t('focus.devSpeedUp')}
            accessibilityHint={t('focus.devSpeedHint')}
            accessibilityState={{ checked: isFastForward }}
            onPress={handleToggleFastForward}
            style={[
              styles.devChip,
              isFastForward && styles.devChipActive,
            ]}
          >
            <AppText
              variant="caption"
              style={[
                styles.devChipText,
                isFastForward && styles.devChipTextActive,
              ]}
            >
              {isFastForward ? t('focus.devSpeedUpActive') : t('focus.devSpeedUp')}
            </AppText>
          </Pressable>
        )}

        {/* Circular progress ring and growing flower art */}
        <View style={styles.canvasContainer}>
          <FocusFlowerCanvas
            stage={stage}
            progress={progress}
            seed={seedNumber}
            durationMinutes={durationMinutes}
            size={240}
            showRing={true}
            themeMode={mode}
          />
        </View>

        {/* Timer display */}
        <AppText
          variant="timer"
          accessibilityRole="timer"
          accessibilityLabel={t('focus.timeLeft', {
            time: formatTimeRemaining(remainingSeconds),
          })}
          style={styles.timerText}
        >
          {formatTimeRemaining(remainingSeconds)}
        </AppText>

        <AppText variant="small" tone="muted" style={styles.subtitleText}>
          {t('focus.growing')}
        </AppText>

        <View style={styles.grow} />

        {/* Take a pass button (one-time placeholder) */}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('focus.takePass')}
          accessibilityHint={t('focus.takePassHint')}
          accessibilityState={{ disabled: passUsed }}
          disabled={passUsed}
          onPress={handleTakePass}
          testID="focus-take-pass"
          style={[
            styles.passButton,
            passUsed && styles.passButtonDisabled,
          ]}
        >
          <AppText
            variant="button"
            style={[
              styles.passButtonText,
              passUsed && styles.passButtonTextDisabled,
            ]}
          >
            {t('focus.takePass')}
          </AppText>
        </Pressable>

        {passUsed && (
          <AppText variant="small" tone="muted" style={styles.passUsedText}>
            {t('focus.passUsed')}
          </AppText>
        )}

        {/* Give up button */}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('focus.giveUp')}
          accessibilityHint={t('focus.giveUpHint')}
          onPress={() => setShowGiveUpDialog(true)}
          style={styles.giveUpButton}
          testID="focus-give-up"
        >
          <AppText variant="button" tone="accent">{t('focus.giveUp')}</AppText>
        </Pressable>
      </ScrollView>

      {/* Give up confirmation modal */}
      <Modal
        visible={showGiveUpDialog}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowGiveUpDialog(false)}
      >
        <View style={styles.scrim}>
          <View
            style={styles.dialog}
            accessible={true}
            accessibilityRole="alert"
            accessibilityLabel={t('focus.giveUpConfirm')}
            accessibilityViewIsModal={true}
            aria-modal={true}
            importantForAccessibility="yes"
          >
            <ScrollView
              contentContainerStyle={styles.dialogContent}
              showsVerticalScrollIndicator={false}
            >
              <AppText variant="body" style={styles.dialogMessage}>
                {t('focus.giveUpConfirm')}
              </AppText>

              <View style={styles.dialogActions}>
                <SecondaryButton
                  label={t('focus.giveUpNo')}
                  accessibilityLabel={t('focus.giveUpNo')}
                  onPress={() => setShowGiveUpDialog(false)}
                  style={styles.dialogButton}
                  testID="focus-give-up-no"
                />

                <PrimaryButton
                  label={t('focus.endNow')}
                  accessibilityLabel={t('focus.endNow')}
                  onPress={handleGiveUpConfirm}
                  style={styles.dialogButton}
                  testID="focus-give-up-confirm"
                />
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>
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
    devChip: {
      alignSelf: 'flex-end',
      minHeight: 48,
      minWidth: 48,
      paddingHorizontal: 12,
      paddingVertical: 8,
      borderWidth: 1,
      borderStyle: 'dashed',
      borderColor: theme.textSecondary,
      borderRadius: 8,
      backgroundColor: theme.surface,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 16,
    },
    devChipActive: {
      backgroundColor: theme.accent,
      borderColor: theme.accent,
    },
    devChipText: {
      color: theme.textSecondary,
    },
    devChipTextActive: {
      color: theme.onAccent,
    },
    content: {
      flexGrow: 1,
      paddingHorizontal: 20,
      paddingBottom: 24,
      alignItems: 'center',
    },
    canvasContainer: {
      width: 240,
      height: 240,
      maxWidth: '100%',
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 20,
    },
    timerText: {
      marginBottom: 8,
      textAlign: 'center',
    },
    subtitleText: {
      textAlign: 'center',
      marginBottom: 8,
    },
    grow: {
      flexGrow: 1,
      minHeight: 24,
    },
    passButton: {
      width: '100%',
      minHeight: 52,
      borderRadius: 14,
      borderWidth: 1.5,
      borderColor: theme.accent,
      backgroundColor: theme.surface,
      alignItems: 'center',
      justifyContent: 'center',
    },
    passButtonDisabled: {
      backgroundColor: theme.disabledBackground,
      borderColor: theme.border,
    },
    passButtonText: {
      color: theme.accent,
    },
    passButtonTextDisabled: {
      color: theme.disabledText,
    },
    passUsedText: {
      marginTop: 8,
      textAlign: 'center',
    },
    giveUpButton: {
      minHeight: 48,
      minWidth: 48,
      alignItems: 'center',
      justifyContent: 'center',
      marginTop: 12,
    },
    scrim: {
      flex: 1,
      backgroundColor: theme.overlay,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: 28,
    },
    dialog: {
      width: '100%',
      maxHeight: '90%',
      backgroundColor: theme.surface,
      borderRadius: 16,
      padding: 20,
    },
    dialogContent: {
      flexGrow: 1,
    },
    dialogMessage: {
      marginBottom: 16,
    },
    dialogActions: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      justifyContent: 'flex-end',
      gap: 8,
    },
    dialogButton: {
      minHeight: 48,
      minWidth: 96,
      paddingHorizontal: 12,
      justifyContent: 'center',
      alignItems: 'center',
    },
  });
}
