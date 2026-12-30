import {Pressable, StyleSheet, View} from 'react-native';
import {
  colors,
  control,
  spacing,
  typography,
} from '../../../../constants/style/tokens';
import {MainText} from '../text/main-text';

export default function SortTabs<T extends string>({
  options,
  value,
  onChange,
}: {
  options: readonly {value: T; label: string}[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <View accessibilityRole="tablist" style={styles.tabs}>
      {options.map(option => {
        const selected = option.value === value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="tab"
            accessibilityState={{selected}}
            onPress={() => onChange(option.value)}
            style={styles.tab}>
            <MainText
              color={selected ? colors.text : colors.muted}
              fontSize={typography.secondary}
              fontWeight={600}>
              {option.label}
            </MainText>
            <View style={[styles.indicator, selected && styles.selected]} />
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  tabs: {flexDirection: 'row', flexWrap: 'wrap', columnGap: spacing.xs},
  tab: {
    minHeight: control.touch,
    minWidth: control.touch,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xs,
    gap: spacing.xs,
  },
  indicator: {height: 2, alignSelf: 'stretch', borderRadius: 1},
  selected: {backgroundColor: colors.accentText},
});
