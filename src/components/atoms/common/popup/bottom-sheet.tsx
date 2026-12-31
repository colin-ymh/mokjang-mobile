import {ReactNode} from 'react';
import {
  type DimensionValue,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import SafeAreaModal from '../layout/safe-area-modal';
import {SafeAreaView} from 'react-native-safe-area-context';
import {useTranslation} from 'react-i18next';
import {
  adaptive,
  colors,
  radius,
  spacing,
  typography,
} from '../../../../constants/style/tokens';
import {useAdaptiveLayout} from '../layout/adaptive-layout';
import {MainText} from '../text/main-text';
import V2IconButton from '../button/v2-icon-button';

export default function BottomSheet({
  visible,
  title,
  onClose,
  onDismiss,
  onShow,
  presentation = 'standard',
  confirm,
  onReset,
  onDelete,
  scroll = false,
  tall = false,
  minHeight,
  prominentTitle = false,
  children,
}: {
  visible: boolean;
  title: string;
  onClose: () => void;
  onDismiss?: () => void;
  onShow?: () => void;
  children: ReactNode;
  presentation?: 'standard' | 'v2';
  onReset?: () => void;
  onDelete?: () => void;
  confirm?: {
    label: string;
    onPress: () => void;
    loading?: boolean;
    disabled?: boolean;
  };
  scroll?: boolean;
  tall?: boolean;
  minHeight?: DimensionValue;
  prominentTitle?: boolean;
}) {
  const {t} = useTranslation();
  const {rail} = useAdaptiveLayout();
  const v2 = presentation === 'v2';
  const content =
    prominentTitle && title ? (
      <>
        <MainText
          accessibilityRole="header"
          fontSize={typography.sheetTitle}
          fontWeight={700}>
          {title}
        </MainText>
        {children}
      </>
    ) : (
      children
    );
  return (
    <SafeAreaModal
      visible={visible}
      transparent
      animationType={rail ? 'fade' : 'slide'}
      onRequestClose={onClose}
      onDismiss={onDismiss}
      onShow={onShow}>
      <KeyboardAvoidingView
        style={[
          styles.overlay,
          v2 && !rail && styles.clearOverlay,
          rail && styles.centered,
        ]}
        behavior={v2 && Platform.OS === 'ios' ? 'height' : undefined}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={onClose}
          accessible={false}
        />
        <SafeAreaView
          edges={['bottom', 'left', 'right']}
          style={[
            styles.sheet,
            tall && styles.tallSheet,
            minHeight !== undefined && {minHeight},
            v2 && styles.v2Sheet,
            prominentTitle && styles.roomySheet,
            rail && styles.panel,
          ]}
          accessibilityViewIsModal>
          <View style={styles.header}>
            <V2IconButton
              icon="close"
              label={t('common.close')}
              onPress={onClose}
            />
            {prominentTitle ? (
              <View style={styles.title} />
            ) : (
              <MainText
                accessibilityRole="header"
                style={[
                  styles.title,
                  (onReset || onDelete) && styles.titleWithActions,
                ]}
                fontSize={typography.section}
                fontWeight={v2 ? 700 : 600}>
                {title}
              </MainText>
            )}
            {onReset && (
              <V2IconButton
                icon="retry"
                label={t('domain.resetAttendanceFilters')}
                onPress={onReset}
              />
            )}
            {v2 && onDelete && (
              <V2IconButton
                icon="trash"
                label={t('domain.delete')}
                onPress={onDelete}
                disabled={confirm?.loading}
                destructive
              />
            )}
            {v2 && confirm ? (
              <V2IconButton
                icon="check"
                label={confirm.label}
                onPress={confirm.onPress}
                loading={confirm.loading}
                disabled={confirm.disabled}
                emphasis
              />
            ) : (
              <View style={styles.emptyAction} />
            )}
          </View>
          {scroll ? (
            <ScrollView
              showsVerticalScrollIndicator={false}
              showsHorizontalScrollIndicator={false}
              style={styles.scroll}
              contentContainerStyle={[
                styles.body,
                prominentTitle && styles.roomyBody,
              ]}
              keyboardShouldPersistTaps="handled">
              {content}
            </ScrollView>
          ) : (
            content
          )}
        </SafeAreaView>
      </KeyboardAvoidingView>
    </SafeAreaModal>
  );
}
const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: colors.backdrop,
  },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.panel,
    borderTopRightRadius: radius.panel,
    padding: spacing.page,
    maxHeight: '85%',
    flexShrink: 1,
    gap: spacing.md,
  },
  centered: {
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.page,
  },
  panel: {width: '100%', maxWidth: adaptive.sheet, borderRadius: radius.sheet},
  tallSheet: {minHeight: '64%'},
  clearOverlay: {backgroundColor: 'transparent'},
  v2Sheet: {
    borderTopLeftRadius: radius.sheet,
    borderTopRightRadius: radius.sheet,
    borderColor: colors.border,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  title: {flex: 1, textAlign: 'center'},
  titleWithActions: {textAlign: 'left'},
  emptyAction: {width: 44},
  roomySheet: {padding: spacing.xl, gap: spacing.lg},
  roomyBody: {gap: spacing.lg},
  scroll: {flexShrink: 1},
  body: {gap: spacing.lg},
  header: {flexDirection: 'row', alignItems: 'center', gap: spacing.sm},
});
