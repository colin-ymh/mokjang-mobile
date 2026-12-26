import {useState} from 'react';
import {Platform, Pressable, StyleSheet} from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import {useTranslation} from 'react-i18next';
import {MainText} from '../text/main-text';
import Button from '../button/button';
import BottomSheet from '../popup/bottom-sheet';
import {
  colors,
  control,
  radius,
  spacing,
  typography,
} from '../../../../constants/style/tokens';
import {
  getDateStringFromDate,
  getTimeStringFromDate,
} from '../../../../utils/date';

type DateFieldProps = {
  value: Date;
  mode: 'date' | 'time';
  onChange: (date: Date) => void;
  disabled?: boolean;
  maximumDate?: Date;
};
export default function DateField({
  value,
  mode,
  onChange,
  disabled = false,
  maximumDate,
}: DateFieldProps) {
  const {t} = useTranslation();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(value);
  const label = t(mode === 'date' ? 'common.date' : 'common.time');
  const formatted =
    mode === 'date'
      ? getDateStringFromDate(value)
      : getTimeStringFromDate(value);
  const handleChange = (_event: unknown, selected: Date) => {
    if (Platform.OS === 'android') {
      setOpen(false);
      onChange(selected);
    } else setDraft(selected);
  };
  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${formatted}`}
        accessibilityState={{expanded: open, disabled}}
        disabled={disabled}
        style={[styles.input, disabled && styles.disabled]}
        onPress={() => {
          setDraft(value);
          setOpen(true);
        }}>
        <MainText fontSize={typography.body} color={colors.text}>
          {formatted}
        </MainText>
      </Pressable>
      {Platform.OS === 'ios' ? (
        <BottomSheet
          title={label}
          visible={open}
          onClose={() => setOpen(false)}>
          <DateTimePicker
            value={draft}
            mode={mode}
            maximumDate={maximumDate}
            display="spinner"
            onValueChange={handleChange}
            onDismiss={() => setOpen(false)}
          />
          <Button
            text={t('common.confirm')}
            onPress={() => {
              onChange(draft);
              setOpen(false);
            }}
          />
        </BottomSheet>
      ) : (
        open && (
          <DateTimePicker
            value={value}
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
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.control,
    paddingHorizontal: spacing.md,
    justifyContent: 'center',
  },
  disabled: {backgroundColor: colors.background},
});
