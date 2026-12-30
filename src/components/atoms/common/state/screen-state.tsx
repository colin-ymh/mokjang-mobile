import {StyleSheet, View} from 'react-native';
import {useTranslation} from 'react-i18next';
import {colors, spacing} from '../../../../constants/style/tokens';
import {MainText} from '../text/main-text';
import Button from '../button/button';
import {SkeletonRows} from './skeleton';
export default function ScreenState({
  kind,
  message,
  onRetry,
}: {
  kind: 'loading' | 'empty' | 'error';
  message?: string;
  onRetry?: () => void;
}) {
  const {t} = useTranslation();
  if (kind === 'loading') return <SkeletonRows kind="record" count={2} />;
  return (
    <View style={styles.container} accessibilityLiveRegion="polite">
      <MainText color={colors.muted}>{message ?? t(`common.${kind}`)}</MainText>
      {kind === 'error' && onRetry && (
        <Button
          variant="secondary"
          width="auto"
          text={t('common.retry')}
          onPress={onRetry}
        />
      )}
    </View>
  );
}
const styles = StyleSheet.create({
  container: {
    minHeight: 120,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
    padding: spacing.lg,
  },
});
