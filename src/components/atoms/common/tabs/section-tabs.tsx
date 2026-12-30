import {useEffect, useRef, useState} from 'react';
import {
  AccessibilityInfo,
  Animated,
  Easing,
  Pressable,
  StyleSheet,
  View,
} from 'react-native';
import {
  colors,
  control,
  radius,
  spacing,
} from '../../../../constants/style/tokens';
import {MainText} from '../text/main-text';
import {SelectOption} from '../input/select-field';
export default function SectionTabs<T extends string>({
  options,
  value,
  onChange,
}: {
  options: readonly SelectOption<T>[];
  value: T;
  onChange: (value: T) => void;
}) {
  const [width, setWidth] = useState(0);
  const [reduceMotion, setReduceMotion] = useState(true);
  const offset = useRef(new Animated.Value(0)).current;
  const layout = useRef({width: 0, count: 0});
  const selected = options.findIndex(option => option.value === value);
  const tabWidth = options.length
    ? Math.max(0, (width - spacing.xs * (options.length + 1)) / options.length)
    : 0;

  useEffect(() => {
    let active = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then(enabled => {
        if (active) setReduceMotion(enabled);
      })
      .catch(() => {});
    const subscription = AccessibilityInfo.addEventListener(
      'reduceMotionChanged',
      setReduceMotion,
    );
    return () => {
      active = false;
      subscription.remove();
    };
  }, []);

  useEffect(() => {
    if (!tabWidth || selected < 0) return;
    const target = selected * (tabWidth + spacing.xs);
    const changedLayout =
      layout.current.width !== width || layout.current.count !== options.length;
    layout.current = {width, count: options.length};
    if (reduceMotion || changedLayout) {
      offset.setValue(target);
      return;
    }
    const animation = Animated.timing(offset, {
      toValue: target,
      duration: 180,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    });
    animation.start();
    return () => animation.stop();
  }, [offset, options.length, reduceMotion, selected, tabWidth, width]);

  return (
    <View
      accessibilityRole="tablist"
      onLayout={event => setWidth(event.nativeEvent.layout.width)}
      style={styles.row}>
      {tabWidth > 0 && selected >= 0 && (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.active,
            {width: tabWidth, transform: [{translateX: offset}]},
          ]}
        />
      )}
      {options.map(option => (
        <Pressable
          key={option.value}
          accessibilityRole="tab"
          accessibilityState={{selected: option.value === value}}
          onPress={() => onChange(option.value)}
          style={styles.tab}>
          <MainText
            color={option.value === value ? colors.primary : colors.muted}
            fontWeight={600}>
            {option.label}
          </MainText>
        </Pressable>
      ))}
    </View>
  );
}
const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: spacing.xs,
    backgroundColor: colors.background,
    borderRadius: radius.control,
    padding: spacing.xs,
  },
  tab: {
    flex: 1,
    minWidth: 0,
    minHeight: control.touch,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: spacing.xs,
    borderRadius: radius.sm,
  },
  active: {
    position: 'absolute',
    left: spacing.xs,
    top: spacing.xs,
    bottom: spacing.xs,
    borderRadius: radius.sm,
    backgroundColor: colors.surface,
  },
});
