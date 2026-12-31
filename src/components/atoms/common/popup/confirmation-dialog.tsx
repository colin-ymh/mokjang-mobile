import type {ReactNode} from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import {useTranslation} from 'react-i18next';
import {SafeAreaView} from 'react-native-safe-area-context';
import {
  adaptive,
  colors,
  radius,
  spacing,
  typography,
} from '../../../../constants/style/tokens';
import Button from '../button/button';
import SafeAreaModal from '../layout/safe-area-modal';
import {MainText} from '../text/main-text';

type ConfirmAction = {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  loading?: boolean;
};

export default function ConfirmationDialog({
  visible = true,
  title,
  children,
  onClose,
  confirm,
  destructive = false,
}: {
  visible?: boolean;
  title: string;
  children: ReactNode;
  onClose: () => void;
  confirm: ConfirmAction;
  destructive?: boolean;
}) {
  const {t} = useTranslation();
  const close = () => {
    if (!confirm.loading) onClose();
  };

  return (
    <SafeAreaModal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={close}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'height' : undefined}
        style={styles.overlay}>
        <SafeAreaView style={styles.safeArea}>
          <View style={styles.dialog} accessibilityViewIsModal>
            <MainText
              accessibilityRole="header"
              fontSize={typography.title}
              fontWeight={700}>
              {title}
            </MainText>
            <ScrollView
              style={styles.scroll}
              contentContainerStyle={styles.content}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}>
              {children}
            </ScrollView>
            <View style={styles.actions}>
              <View style={styles.action}>
                <Button
                  fontSize={typography.body}
                  variant="secondary"
                  text={t('domain.cancel')}
                  disabled={confirm.loading}
                  onPress={close}
                />
              </View>
              <View style={styles.action}>
                <Button
                  fontSize={typography.body}
                  variant={destructive ? 'destructive' : 'primary'}
                  text={confirm.label}
                  disabled={confirm.disabled}
                  loading={confirm.loading}
                  onPress={confirm.onPress}
                />
              </View>
            </View>
          </View>
        </SafeAreaView>
      </KeyboardAvoidingView>
    </SafeAreaModal>
  );
}

const styles = StyleSheet.create({
  overlay: {flex: 1, backgroundColor: colors.backdrop},
  safeArea: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.page,
  },
  dialog: {
    width: '100%',
    maxWidth: adaptive.dialog,
    flexShrink: 1,
    backgroundColor: colors.surface,
    borderRadius: radius.panel,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xxl + spacing.sm,
    paddingBottom: spacing.xl,
    gap: spacing.xl,
  },
  scroll: {flexGrow: 0, flexShrink: 1},
  content: {gap: spacing.md},
  actions: {flexDirection: 'row', gap: spacing.sm},
  action: {flex: 1, minWidth: 0},
});
