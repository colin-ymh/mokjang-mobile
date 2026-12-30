import {useEffect, useState} from 'react';
import {
  Keyboard,
  Platform,
  Pressable,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import {useTranslation} from 'react-i18next';
import {MainText} from '../text/main-text';
import Button from '../button/button';
import {V2Icon} from '../button/v2-icon-button';
import BottomSheet from '../popup/bottom-sheet';
import CalendarGrid from './calendar-grid';
import {
  colors,
  control,
  radius,
  spacing,
  typography,
} from '../../../../constants/style/tokens';
import {
  getDateFromString,
  getDateStringFromDate,
  getTimeStringFromDate,
} from '../../../../utils/date';
import {getFormattedDate} from '../../../../utils/format';

type DateFieldProps = {
  value: Date | null;
  fieldLabel?: string;
  mode: 'date' | 'time';
  onChange: (date: Date) => void;
  onClear?: () => void;
  onValidityChange?: (valid: boolean) => void;
  disabled?: boolean;
  maximumDate?: Date;
  isDateSelectable?: (date: Date) => boolean;
  initialDate?: Date;
  appearance?: 'standard' | 'grouped';
  inline?: boolean;
};
export default function DateField({
  value,
  fieldLabel,
  mode,
  onChange,
  onClear,
  onValidityChange,
  disabled = false,
  maximumDate,
  isDateSelectable,
  initialDate,
  appearance = 'standard',
  inline = false,
}: DateFieldProps) {
  const {t, i18n} = useTranslation();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<Date>(value ?? initialDate ?? new Date());
  const isDate = mode === 'date';
  const inlineTime = inline && !isDate;
  const dateValue = isDate && value ? getDateStringFromDate(value) : '';
  const [text, setText] = useState(dateValue);
  const [invalid, setInvalid] = useState(false);

  useEffect(() => {
    setText(dateValue);
    setInvalid(false);
  }, [dateValue]);

  const changeDate = (input: string) => {
    const formattedInput = getFormattedDate(input);
    setText(formattedInput);
    const selected = getDateFromString(
      formattedInput.length === 10 ? formattedInput : '',
    );
    const valid = Boolean(
      selected &&
        (!isDateSelectable || isDateSelectable(selected)) &&
        (!maximumDate || formattedInput <= getDateStringFromDate(maximumDate)),
    );
    const blank = !formattedInput && (Boolean(onClear) || value === null);
    setInvalid(formattedInput.length === 10 && !valid);
    onValidityChange?.(valid || blank);
    if (selected && valid && formattedInput !== dateValue) {
      if (value) {
        selected.setHours(
          value.getHours(),
          value.getMinutes(),
          value.getSeconds(),
          value.getMilliseconds(),
        );
      }
      onChange(selected);
    } else if (!formattedInput && value && onClear) {
      onClear();
    }
  };

  const finishDateEntry = () => {
    if (text === dateValue) return;
    setInvalid(true);
    if (!onValidityChange) setText(dateValue);
  };

  const openPicker = () => {
    Keyboard.dismiss();
    const start = value ?? initialDate ?? new Date();
    setDraft(maximumDate && start > maximumDate ? maximumDate : start);
    setOpen(current => !current);
  };
  const commitPicker = (selected: Date) => {
    if (isDate) {
      if (isDateSelectable && !isDateSelectable(selected)) return;
      setText(getDateStringFromDate(selected));
      setInvalid(false);
      onValidityChange?.(true);
    }
    onChange(selected);
    setOpen(false);
  };
  const label =
    fieldLabel ?? t(mode === 'date' ? 'common.date' : 'common.time');
  const formatted =
    value === null
      ? t('common.select')
      : mode === 'date'
      ? getDateStringFromDate(value)
      : getTimeStringFromDate(value);
  const handleChange = (_event: unknown, selected: Date) => {
    if (Platform.OS === 'android') {
      commitPicker(selected);
    } else if (inlineTime) onChange(selected);
    else setDraft(selected);
  };
  return (
    <>
      {isDate ? (
        <>
          <View
            style={[
              styles.input,
              styles.dateInputRow,
              disabled && styles.disabled,
              invalid && styles.invalid,
            ]}>
            <TextInput
              accessibilityLabel={label}
              editable={!disabled}
              value={text}
              placeholder={t('placeholder.date')}
              placeholderTextColor={colors.muted}
              keyboardType="number-pad"
              returnKeyType="done"
              onChangeText={changeDate}
              onBlur={finishDateEntry}
              style={styles.dateInput}
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('domain.openCalendar', {field: label})}
              accessibilityState={{expanded: open, disabled}}
              disabled={disabled}
              onPress={openPicker}
              style={({pressed}) => [
                styles.calendar,
                pressed && styles.calendarPressed,
              ]}>
              <V2Icon
                name="calendar"
                size={20}
                color={disabled ? colors.muted : colors.text}
              />
            </Pressable>
          </View>
          {invalid && (
            <MainText accessibilityLiveRegion="polite" color={colors.danger}>
              {t('domain.invalidDate')}
            </MainText>
          )}
        </>
      ) : (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${label}: ${formatted}`}
          accessibilityState={{expanded: open, disabled}}
          disabled={disabled}
          style={[styles.input, disabled && styles.disabled]}
          onPress={openPicker}>
          <MainText
            fontSize={typography.body}
            color={value ? colors.text : colors.muted}>
            {formatted}
          </MainText>
          <V2Icon
            name={inlineTime && open ? 'up' : 'down'}
            size={16}
            color={colors.muted}
          />
        </Pressable>
      )}
      {isDate ? (
        <BottomSheet
          title={label}
          visible={open}
          presentation="v2"
          tall
          confirm={{
            label: t('common.confirm'),
            disabled: isDateSelectable ? !isDateSelectable(draft) : undefined,
            onPress: () => commitPicker(draft),
          }}
          scroll
          onClose={() => setOpen(false)}>
          {open && (
            <CalendarGrid
              value={draft}
              maximumDate={maximumDate}
              isDateSelectable={isDateSelectable}
              onChange={setDraft}
            />
          )}
        </BottomSheet>
      ) : Platform.OS === 'ios' && inlineTime ? (
        open && (
          <DateTimePicker
            value={value ?? draft}
            mode={mode}
            maximumDate={maximumDate}
            locale={i18n?.resolvedLanguage || i18n?.language}
            display="spinner"
            onValueChange={handleChange}
          />
        )
      ) : Platform.OS === 'ios' ? (
        <BottomSheet
          title={label}
          visible={open}
          presentation={appearance === 'grouped' ? 'v2' : 'standard'}
          onClose={() => setOpen(false)}>
          <DateTimePicker
            value={draft}
            mode={mode}
            maximumDate={maximumDate}
            locale={i18n?.resolvedLanguage || i18n?.language}
            display="spinner"
            onValueChange={handleChange}
            onDismiss={() => setOpen(false)}
          />
          <Button
            text={t('common.confirm')}
            onPress={() => commitPicker(draft)}
          />
        </BottomSheet>
      ) : (
        open && (
          <DateTimePicker
            value={draft}
            mode={mode}
            maximumDate={maximumDate}
            display="default"
            onValueChange={handleChange}
            onDismiss={() => setOpen(false)}
          />
        )
      )}
    </>
  );
}
const styles = StyleSheet.create({
  input: {
    minHeight: control.height,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.control,
    paddingHorizontal: spacing.md,
    justifyContent: 'space-between',
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  dateInputRow: {paddingRight: 0},
  dateInput: {
    flex: 1,
    minWidth: 0,
    minHeight: control.touch,
    paddingVertical: spacing.xs,
    color: colors.text,
    fontSize: typography.body,
  },
  calendar: {
    width: control.touch,
    minHeight: control.touch,
    alignItems: 'center',
    justifyContent: 'center',
  },
  calendarPressed: {opacity: 0.65},
  invalid: {borderColor: colors.danger},
  disabled: {backgroundColor: colors.background},
});
