import {createContext, ReactNode, useCallback, useRef} from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleProp,
  ViewStyle,
  StyleSheet,
  View,
} from 'react-native';
import {SafeAreaView, Edge} from 'react-native-safe-area-context';
import {
  colors,
  control,
  spacing,
  typography,
} from '../../../../constants/style/tokens';
import {MainText} from '../text/main-text';
import Button from '../button/button';
import V2IconButton from '../button/v2-icon-button';
import useScrollToTopButton from '../../../../hooks/use-scroll-to-top-button';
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

export const floatingHeaderInset = control.touch + spacing.sm + spacing.lg;

export const ScrollRevealContext = createContext<
  ((target: View) => void) | null
>(null);

type Props = {
  children: ReactNode;
  header?: ReactNode;
  floatingHeader?: ReactNode;
  footer?: ReactNode;
  contentStyle?: StyleProp<ViewStyle>;
  scroll?: boolean;
  grouped?: boolean;
  edges?: Edge[];
  scrollToTop?: {visible: boolean; onPress: () => void};
};
export default function ScreenLayout({
  children,
  header,
  floatingHeader,
  footer,
  contentStyle,
  scroll = false,
  grouped = false,
  scrollToTop,
  edges = ['top', 'left', 'right'],
}: Props) {
  const scrollRef = useRef<ScrollView>(null);
  const scrollOffset = useRef(0);
  const {t} = useTranslation();
  const ownScrollToTop = useScrollToTopButton(() =>
    scrollRef.current?.scrollTo({y: 0, animated: true}),
  );
  const topButton = scroll ? ownScrollToTop : scrollToTop;
  const scrollAction = topButton?.visible && (
    <View pointerEvents="box-none" style={styles.scrollAction}>
      <V2IconButton
        icon="top"
        label={t('common.scrollToTop')}
        onPress={topButton.onPress}
      />
    </View>
  );
  const topInset = floatingHeader ? floatingHeaderInset : 0;
  const reveal = useCallback(
    (target: View) => {
      const scrollView = scrollRef.current;
      scrollView
        ?.getNativeScrollRef()
        ?.measureInWindow((_, viewportY, __, viewportHeight) => {
          target.measureInWindow(
            (_targetX, targetY, _targetWidth, targetHeight) => {
              const visibleTop = viewportY + topInset;
              const visibleBottom = viewportY + viewportHeight - spacing.sm;
              if (targetHeight <= 0 || visibleBottom <= visibleTop) return;

              const aboveTop = targetY - visibleTop;
              const pastBottom = targetY + targetHeight - visibleBottom;
              // Keep the start of tall sections visible so the rest can be scrolled into view.
              const delta = Math.min(aboveTop, Math.max(0, pastBottom));
              if (Math.abs(delta) > 1) {
                scrollView.scrollTo({
                  y: Math.max(0, scrollOffset.current + delta),
                  animated: true,
                });
              }
            },
          );
        });
    },
    [topInset],
  );
  const container = [styles.container, grouped && styles.grouped];
  return (
    <SafeAreaView edges={edges} style={container}>
      <KeyboardAvoidingView
        style={container}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        {header}
        {scroll ? (
          <View style={styles.body}>
            <ScrollView
              showsVerticalScrollIndicator={false}
              showsHorizontalScrollIndicator={false}
              ref={scrollRef}
              onScroll={event => {
                ownScrollToTop.onScroll(event);
                scrollOffset.current = Math.max(
                  0,
                  event.nativeEvent.contentOffset.y,
                );
              }}
              scrollEventThrottle={16}
              style={container}
              contentContainerStyle={[
                styles.content,
                Boolean(floatingHeader) && styles.scrollUnderHeader,
                contentStyle,
              ]}
              keyboardShouldPersistTaps="handled">
              <ScrollRevealContext.Provider value={reveal}>
                {children}
              </ScrollRevealContext.Provider>
            </ScrollView>
            {scrollAction}
          </View>
        ) : (
          <View
            style={[
              container,
              styles.content,
              Boolean(floatingHeader) && styles.listUnderHeader,
              contentStyle,
            ]}>
            {children}
            {scrollAction}
          </View>
        )}
        {floatingHeader && (
          <View pointerEvents="box-none" style={styles.floatingHeader}>
            {floatingHeader}
          </View>
        )}
        {footer && (
          <View style={[styles.footer, grouped && styles.groupedFooter]}>
            {footer}
          </View>
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
const styles = StyleSheet.create({
  container: {flex: 1, backgroundColor: colors.surface},
  body: {flex: 1},
  scrollAction: {
    position: 'absolute',
    bottom: spacing.md,
    end: spacing.page,
    zIndex: 1,
  },
  grouped: {backgroundColor: colors.groupedBackground},
  groupedFooter: {borderTopWidth: 0, paddingTop: 0},
  content: {
    paddingHorizontal: spacing.page,
    paddingVertical: spacing.lg,
    gap: spacing.lg,
  },
  floatingHeader: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 1,
  },
  scrollUnderHeader: {paddingTop: floatingHeaderInset},
  listUnderHeader: {paddingVertical: 0},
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
