import {useState} from 'react';
import {FlatList, Pressable, StyleSheet, View} from 'react-native';
import {useTranslation} from 'react-i18next';
import {
  colors,
  control,
  radius,
  spacing,
  typography,
} from '../../../../constants/style/tokens';
import {MainText} from '../text/main-text';
import BottomSheet from '../popup/bottom-sheet';
export type SelectOption<T extends string> = {value: T; label: string};
type Props<T extends string> = {
  label: string;
  value?: T;
  options: readonly SelectOption<T>[];
  onChange: (value: T) => void;
  disabled?: boolean;
};
export default function SelectField<T extends string>({
  label,
  value,
  options,
  onChange,
  disabled = false,
}: Props<T>) {
  const [open, setOpen] = useState(false);
  const {t} = useTranslation();
  const selected = options.find(option => option.value === value);
  return (
    <View style={styles.wrapper}>
      <MainText fontSize={typography.label} fontWeight={600}>
        {label}
      </MainText>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${
          selected?.label ?? t('common.select')
        }`}
        accessibilityState={{expanded: open, disabled}}
        disabled={disabled}
        style={[styles.trigger, disabled && styles.disabled]}
        onPress={() => setOpen(true)}>
        <MainText
          style={styles.value}
          numberOfLines={1}
          fontSize={typography.body}
          color={selected ? colors.text : colors.muted}>
          {selected?.label ?? t('common.select')}
        </MainText>
        <MainText color={colors.muted}>⌄</MainText>
      </Pressable>
      <BottomSheet title={label} visible={open} onClose={() => setOpen(false)}>
        <FlatList
          style={styles.options}
          data={options}
          keyExtractor={option => option.value}
          keyboardShouldPersistTaps="handled"
          ListEmptyComponent={
            <MainText color={colors.muted}>{t('common.empty')}</MainText>
          }
          renderItem={({item}) => (
            <Pressable
              accessibilityRole="radio"
              accessibilityState={{checked: item.value === value}}
              style={styles.option}
              onPress={() => {
                onChange(item.value);
                setOpen(false);
              }}>
              <MainText style={styles.value} fontSize={typography.body}>
                {item.label}
              </MainText>
              {item.value === value && (
                <MainText color={colors.primary}>✓</MainText>
              )}
            </Pressable>
          )}
        />
      </BottomSheet>
    </View>
  );
}
const styles = StyleSheet.create({
  wrapper: {minWidth: 0, gap: spacing.sm},
  trigger: {
    minHeight: control.height,
    paddingVertical: spacing.sm,
    borderRadius: radius.control,
    borderColor: colors.border,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  disabled: {backgroundColor: colors.background},
  value: {flex: 1, minWidth: 0},
  options: {flexShrink: 1},
  option: {
    minHeight: control.height,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderBottomWidth: 1,
    borderColor: colors.border,
    paddingVertical: spacing.sm,
  },
});
