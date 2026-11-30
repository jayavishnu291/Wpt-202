import {
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { t } from '../../../t';
import { DAY_THEME } from '../../ui/theme';

export type PermissionType =
  | 'notifications'
  | 'alarms'
  | 'exactAlarms'
  | 'fullScreenAlarm'
  | 'usageAccess'
  | 'displayOverApps';

type MessageKey = Parameters<typeof t>[0];

const PERMISSION_CONTENT: Record<
  PermissionType,
  { messageKey: MessageKey; icon: string }
> = {
  notifications: {
    messageKey: 'permissions.notifications.explainer',
    icon: '\u{1F514}',
  },
  alarms: {
    messageKey: 'permissions.alarmsIphone.explainer',
    icon: '\u{23F0}',
  },
  exactAlarms: {
    messageKey: 'permissions.exactAlarms.explainer',
    icon: '\u{23F0}',
  },
  fullScreenAlarm: {
    messageKey: 'permissions.fullScreenAlarm.explainer',
    icon: '\u{1F305}',
  },
  usageAccess: {
    messageKey: 'permissions.usageAccess.explainer',
    icon: '\u{1F4F1}',
  },
  displayOverApps: {
    messageKey: 'permissions.overlay.explainer',
    icon: '\u{1F4AC}',
  },
};

export interface PermissionSheetProps {
  visible: boolean;
  permissionType?: PermissionType;
  title?: string;
  message?: string;
  continueLabel?: string;
  notNowLabel?: string;
  onContinue: () => void;
  onNotNow: () => void;
}

export default function PermissionSheet({
  visible,
  permissionType = 'notifications',
  title,
  message,
  continueLabel,
  notNowLabel,
  onContinue,
  onNotNow,
}: PermissionSheetProps) {
  const content = PERMISSION_CONTENT[permissionType];

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onNotNow}
    >
      <View style={styles.overlay}>
        <View accessibilityViewIsModal style={styles.sheet}>
          <View style={styles.handle} />

          <View style={styles.iconContainer}>
            <Text style={styles.icon}>{content.icon}</Text>
          </View>

          <Text accessibilityRole="header" style={styles.title}>
            {title ?? t('onboarding.permissionSheetTitle')}
          </Text>

          <Text style={styles.message}>
            {message ?? t(content.messageKey)}
          </Text>

          <Text style={styles.note}>
            You can make this choice later in your settings.
          </Text>

          <Pressable
            accessibilityRole="button"
            onPress={onContinue}
            style={({ pressed }) => [
              styles.primaryButton,
              pressed && styles.primaryButtonPressed,
            ]}
          >
            <Text style={styles.primaryButtonText}>
              {continueLabel ?? t('onboarding.permissionContinue')}
            </Text>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            onPress={onNotNow}
            style={styles.secondaryButton}
          >
            <Text style={styles.secondaryButtonText}>
              {notNowLabel ?? t('onboarding.permissionNotNow')}
            </Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(11, 16, 32, 0.55)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: DAY_THEME.background,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 24,
    paddingTop: 14,
    paddingBottom: Platform.OS === 'ios' ? 36 : 24,
    alignItems: 'center',
  },
  handle: {
    width: 42,
    height: 5,
    borderRadius: 4,
    backgroundColor: DAY_THEME.surfaceBorder,
    marginBottom: 26,
  },
  iconContainer: {
    width: 68,
    height: 68,
    borderRadius: 22,
    backgroundColor: DAY_THEME.surface,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 18,
  },
  icon: {
    fontSize: 32,
  },
  title: {
    fontSize: 23,
    lineHeight: 30,
    fontWeight: '700',
    color: DAY_THEME.text,
    textAlign: 'center',
    marginBottom: 12,
  },
  message: {
    fontSize: 16,
    lineHeight: 24,
    color: DAY_THEME.textSoft,
    textAlign: 'center',
    marginBottom: 12,
  },
  note: {
    fontSize: 13,
    lineHeight: 20,
    color: DAY_THEME.textSoft,
    textAlign: 'center',
    marginBottom: 24,
  },
  primaryButton: {
    width: '100%',
    minHeight: 56,
    borderRadius: 16,
    backgroundColor: DAY_THEME.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryButtonPressed: {
    backgroundColor: DAY_THEME.accentPressed,
  },
  primaryButtonText: {
    fontSize: 18,
    fontWeight: '700',
    color: DAY_THEME.primaryButtonText,
  },
  secondaryButton: {
    width: '100%',
    minHeight: 52,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  secondaryButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: DAY_THEME.textSoft,
  },
});
