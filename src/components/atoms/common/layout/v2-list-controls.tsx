import type {ReactNode} from 'react';
import {Pressable, StyleSheet, View} from 'react-native';
import {useTranslation} from 'react-i18next';
import {
  colors,
  control,
  radius,
  spacing,
  typography,
} from '../../../../constants/style/tokens';
import V2IconButton, {V2Icon, v2ActionStyles} from '../button/v2-icon-button';
import BorderInput from '../input/border-input';
import {MainText} from '../text/main-text';

export function V2SearchInput({
  label,
  placeholder = label,
  value,
  onChange,
  onSearch,
  roomy = false,
}: {
  label: string;
  placeholder?: string;
  value: string;
  onChange: (value: string) => void;
  onSearch?: () => void;
  roomy?: boolean;
}) {
  return (
    <View>
      <BorderInput
        accessibilityLabel={label}
        placeholder={placeholder}
        value={value}
        onChangeText={onChange}
        onSubmitEditing={onSearch}
        returnKeyType="search"
        style={[styles.input, roomy && styles.roomyInput]}
      />
      <View pointerEvents="none" style={styles.icon}>
        <V2Icon name="search" color={colors.muted} size={17} />
      </View>
    </View>
  );
}

export function V2ListSearch({
  label,
  placeholder,
  value,
  onChange,
  onSearch,
  onFilter,
  onAdd,
  addLabel,
  addDisabled = false,
}: {
  label: string;
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
  onSearch: () => void;
  onFilter?: () => void;
  onAdd: () => void;
  addLabel: string;
  addDisabled?: boolean;
}) {
  const {t} = useTranslation();
  return (
    <View
      pointerEvents="box-none"
      style={[v2ActionStyles.bar, v2ActionStyles.listBar]}>
      <View style={styles.search}>
        <V2SearchInput
          label={label}
          placeholder={placeholder}
          value={value}
          onChange={onChange}
          onSearch={onSearch}
        />
      </View>
      {onFilter && (
        <V2IconButton
          icon="filter"
          label={t('domain.filters')}
          onPress={onFilter}
        />
      )}
      <V2IconButton
        icon="add"
        emphasis
        disabled={addDisabled}
        label={addLabel}
        onPress={onAdd}
      />
    </View>
  );
}

export function V2FilterSearch({
  label,
  value,
  onPress,
}: {
  label: string;
  value?: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={value ? `${label}, ${value}` : label}
      onPress={onPress}
      style={styles.filterSearch}>
      <V2Icon name="search" size={18} color={colors.muted} />
      <MainText
        style={styles.filterValue}
        numberOfLines={1}
        color={value ? colors.text : colors.muted}>
        {value ?? label}
      </MainText>
    </Pressable>
  );
}

export function V2AppliedFilters({
  items,
  onEdit,
}: {
  onEdit: (label: string) => void;
  items: readonly (
    | false
    | {label: string; value: string; leading?: ReactNode}
  )[];
}) {
  const active = items.filter(item => item !== false);
  if (!active.length) return null;

  return (
    <View style={styles.appliedFilters}>
      {active.map(({label, value, leading}) => (
        <Pressable
          key={label}
          style={({pressed}) => [
            styles.filterChip,
            pressed && styles.filterPressed,
          ]}
          accessibilityRole="button"
          onPress={() => onEdit(label)}
          accessibilityLabel={`${label}, ${value}`}>
          <MainText fontSize={typography.caption} color={colors.muted}>
            {label}
          </MainText>
          {leading}
          <MainText
            style={styles.filterValue}
            numberOfLines={2}
            fontSize={typography.label}
            fontWeight={600}>
            {value}
          </MainText>
          <V2Icon name="down" size={12} color={colors.muted} />
        </Pressable>
      ))}
    </View>
  );
}

export function filterDateRange(from?: string, to?: string) {
  return [from, to].map(date => date ?? '…').join(' – ');
}

export function V2Order({
  label,
  ascending,
  onPress,
}: {
  label: string;
  ascending: boolean;
  onPress: () => void;
}) {
  const {t} = useTranslation();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${label}, ${t(
        ascending ? 'domain.ascending' : 'domain.descending',
      )}`}
      onPress={onPress}
      style={styles.order}>
      <MainText color={colors.muted} style={styles.orderLabel}>
        {label}
      </MainText>
      <V2Icon name={ascending ? 'up' : 'down'} size={16} color={colors.muted} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  appliedFilters: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: spacing.xs,
    marginBottom: spacing.sm,
  },
  filterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    maxWidth: '100%',
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radius.control,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    minHeight: control.touch,
  },
  filterSearch: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: control.height,
    paddingHorizontal: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radius.control,
    borderColor: colors.border,
    borderWidth: 1,
  },
  filterValue: {flexShrink: 1, minWidth: 0},
  filterPressed: {backgroundColor: colors.background},
  search: {flex: 1, minWidth: 0},
  input: {paddingLeft: spacing.xxl, borderRadius: radius.grouped},
  roomyInput: {minHeight: control.settingsField},
  icon: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: spacing.md,
    justifyContent: 'center',
  },
  order: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    minHeight: control.touch,
    flexShrink: 1,
  },
  orderLabel: {flexShrink: 1},
});
