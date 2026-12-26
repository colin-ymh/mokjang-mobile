import {ReactNode} from 'react';
import {Pressable, StyleSheet, View} from 'react-native';
import SafeAreaModal from '../layout/safe-area-modal';
import {SafeAreaView} from 'react-native-safe-area-context';
import {useTranslation} from 'react-i18next';
import {
  colors,
  radius,
  spacing,
  typography,
} from '../../../../constants/style/tokens';
import {MainText} from '../text/main-text';
import Button from '../button/button';

export default function BottomSheet({
  visible,
  title,
  onClose,
  children,
}: {
  visible: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const {t} = useTranslation();
  return (
    <SafeAreaModal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}>
      <View style={styles.overlay}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={onClose}
          accessible={false}
        />
        <SafeAreaView
          edges={['bottom', 'left', 'right']}
          style={styles.sheet}
          accessibilityViewIsModal>
          <View style={styles.header}>
            <MainText
              fontSize={typography.section}
              fontWeight={600}
              style={styles.title}>
              {title}
            </MainText>
            <Button
              width="auto"
              variant="secondary"
              text={t('common.close')}
              onPress={onClose}
            />
          </View>
          {children}
        </SafeAreaView>
      </View>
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
    gap: spacing.md,
  },
  header: {flexDirection: 'row', alignItems: 'center', gap: spacing.sm},
  title: {flex: 1},
});
