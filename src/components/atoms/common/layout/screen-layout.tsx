import {ReactNode} from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import {SafeAreaView, Edge} from 'react-native-safe-area-context';
import {colors, spacing, typography} from '../../../../constants/style/tokens';
import {MainText} from '../text/main-text';
import Button from '../button/button';
import {useTranslation} from 'react-i18next';

export const PageHeader = ({
  title,
  onBack,
  action,
}: {
  title: string;
  onBack?: () => void;
  action?: ReactNode;
}) => {
  const {t} = useTranslation();
  return (
    <View style={styles.header}>
      {onBack && (
        <Button
          width={44}
          variant="secondary"
          text="‹"
          accessibilityLabel={t('common.back')}
          onPress={onBack}
        />
      )}
      <MainText
        accessibilityRole="header"
        style={styles.title}
        fontSize={typography.title}
        fontWeight={700}>
        {title}
      </MainText>
      {action}
    </View>
  );
};

type Props = {
  children: ReactNode;
  header?: ReactNode;
  footer?: ReactNode;
  scroll?: boolean;
  edges?: Edge[];
};
export default function ScreenLayout({
  children,
  header,
  footer,
  scroll = false,
  edges = ['top', 'left', 'right'],
}: Props) {
  return (
    <SafeAreaView edges={edges} style={styles.container}>
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        {header}
        {scroll ? (
          <ScrollView
            style={styles.container}
            contentContainerStyle={styles.content}
            keyboardShouldPersistTaps="handled">
            {children}
          </ScrollView>
        ) : (
          <View style={[styles.container, styles.content]}>{children}</View>
        )}
        {footer && <View style={styles.footer}>{footer}</View>}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
const styles = StyleSheet.create({
  container: {flex: 1, backgroundColor: colors.surface},
  content: {
    paddingHorizontal: spacing.page,
    paddingVertical: spacing.lg,
    gap: spacing.lg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.page,
    paddingVertical: spacing.md,
    gap: spacing.sm,
  },
  title: {flex: 1},
  footer: {
    padding: spacing.page,
    borderTopWidth: 1,
    borderColor: colors.border,
  },
});
