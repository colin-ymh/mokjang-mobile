import {Pressable, StyleSheet, View} from 'react-native';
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
  return (
    <View style={styles.row}>
      {options.map(option => (
        <Pressable
          key={option.value}
          accessibilityRole="tab"
          accessibilityState={{selected: option.value === value}}
          onPress={() => onChange(option.value)}
          style={[styles.tab, option.value === value && styles.active]}>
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
  active: {backgroundColor: colors.surface},
});
