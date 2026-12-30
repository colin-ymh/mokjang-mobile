import {useMemo, useState} from 'react';
import {Pressable, StyleSheet, View} from 'react-native';
import {useTranslation} from 'react-i18next';
import {GRAY} from '../../../../constants/style/color';
import {colors, control, spacing} from '../../../../constants/style/tokens';
import {getDateStringFromDate} from '../../../../utils/date';
import {V2Icon} from '../button/v2-icon-button';
import {MainText} from '../text/main-text';
import SelectField from '../input/select-field';

const datesInMonth = (date: Date, monthOffset = 0, day = 1) => {
  const result = new Date(date);
  result.setFullYear(date.getFullYear(), date.getMonth() + monthOffset, day);
  return result;
};

export default function CalendarGrid({
  value,
  maximumDate,
  isDateSelectable,
  onChange,
}: {
  value: Date;
  maximumDate?: Date;
  isDateSelectable?: (date: Date) => boolean;
  onChange: (date: Date) => void;
}) {
  const {t, i18n} = useTranslation();
  const language = i18n?.resolvedLanguage || i18n?.language || 'en';
  const [month, setMonth] = useState(() => datesInMonth(value));
  const yearLabel = useMemo(
    () => new Intl.DateTimeFormat(language, {year: 'numeric'}),
    [language],
  );
  const monthLabel = useMemo(
    () => new Intl.DateTimeFormat(language, {month: 'short'}),
    [language],
  );
  const weekdayName = useMemo(
    () => new Intl.DateTimeFormat(language, {weekday: 'short'}),
    [language],
  );
  const fullDate = useMemo(
    () => new Intl.DateTimeFormat(language, {dateStyle: 'full'}),
    [language],
  );

  const firstWeekday = month.getDay();
  const dayCount = datesInMonth(month, 1, 0).getDate();
  const selected = getDateStringFromDate(value);
  const maximum = maximumDate && getDateStringFromDate(maximumDate);
  const nextMonth = datesInMonth(month, 1);
  const nextDisabled = Boolean(
    maximum && getDateStringFromDate(nextMonth) > maximum,
  );

  const year = month.getFullYear();
  const monthIndex = month.getMonth();
  const earliestYear = Math.min(1900, year);
  const latestYear =
    maximumDate?.getFullYear() ?? Math.max(year, new Date().getFullYear() + 10);
  const latestMonth =
    maximumDate?.getFullYear() === year ? maximumDate.getMonth() : 11;
  const years = Array.from(
    {length: latestYear - earliestYear + 1},
    (_, index) => {
      const y = latestYear - index;
      return {value: String(y), label: yearLabel.format(new Date(y, 0, 1))};
    },
  );
  const months = Array.from({length: latestMonth + 1}, (_, index) => ({
    value: String(index),
    label: monthLabel.format(datesInMonth(month, index - monthIndex)),
  }));
  const chooseMonth = (newYear: number, newMonth: number) => {
    const first = new Date(month);
    first.setFullYear(newYear, newMonth, 1);
    setMonth(first);
    if (isDateSelectable) return;

    const lastDay = datesInMonth(first, 1, 0).getDate();
    const chosen = datesInMonth(first, 0, Math.min(value.getDate(), lastDay));
    if (
      maximumDate &&
      getDateStringFromDate(chosen) > getDateStringFromDate(maximumDate)
    ) {
      chosen.setDate(maximumDate.getDate());
    }
    onChange(chosen);
  };

  return (
    <View style={styles.calendar}>
      <View style={styles.header}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('domain.previousMonth')}
          onPress={() => setMonth(current => datesInMonth(current, -1))}
          style={({pressed}) => [
            styles.monthButton,
            pressed && styles.pressed,
          ]}>
          <V2Icon name="previous" size={18} color={colors.muted} />
        </Pressable>
        <View style={styles.monthFields}>
          <View style={styles.monthField}>
            <SelectField
              label={t('domain.calendarYear')}
              showLabel={false}
              value={String(year)}
              options={years}
              presentation="picker"
              onChange={option => {
                const newYear = Number(option);
                const limit =
                  maximumDate?.getFullYear() === newYear
                    ? maximumDate.getMonth()
                    : 11;
                chooseMonth(newYear, Math.min(monthIndex, limit));
              }}
            />
          </View>
          <View style={styles.monthField}>
            <SelectField
              label={t('domain.calendarMonth')}
              showLabel={false}
              value={String(monthIndex)}
              options={months}
              presentation="picker"
              onChange={option => chooseMonth(year, Number(option))}
            />
          </View>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('domain.nextMonth')}
          accessibilityState={{disabled: nextDisabled}}
          disabled={nextDisabled}
          onPress={() =>
            setMonth(current => {
              const target = datesInMonth(current, 1);
              return maximum && getDateStringFromDate(target) > maximum
                ? current
                : target;
            })
          }
          style={({pressed}) => [
            styles.monthButton,
            nextDisabled && styles.disabledMonth,
            pressed && styles.pressed,
          ]}>
          <V2Icon name="next" size={18} color={colors.muted} />
        </Pressable>
      </View>
      <View style={styles.row}>
        {Array.from({length: 7}, (_, day) => {
          const label = weekdayName.format(new Date(2024, 0, 7 + day));
          return (
            <View key={day} style={styles.cell}>
              <MainText color={colors.muted}>{label}</MainText>
            </View>
          );
        })}
      </View>
      {Array.from({length: 6}, (_row, week) => (
        <View key={week} style={styles.row}>
          {Array.from({length: 7}, (_, weekday) => {
            const day = week * 7 + weekday - firstWeekday + 1;
            if (day < 1 || day > dayCount) {
              return <View key={weekday} style={styles.cell} />;
            }
            const date = datesInMonth(month, 0, day);
            const key = getDateStringFromDate(date);
            const isSelected = key === selected;
            const disabled =
              Boolean(maximum && key > maximum) ||
              Boolean(isDateSelectable && !isDateSelectable(date));

            return (
              <Pressable
                key={key}
                accessibilityRole="button"
                accessibilityLabel={fullDate.format(date)}
                accessibilityState={{disabled, selected: isSelected}}
                disabled={disabled}
                onPress={() => onChange(date)}
                style={({pressed}) => [styles.cell, pressed && styles.pressed]}>
                <View style={[styles.day, isSelected && styles.selected]}>
                  <MainText
                    color={
                      isSelected
                        ? colors.surface
                        : disabled
                        ? GRAY.SEMI_LIGHT
                        : colors.text
                    }
                    fontWeight={isSelected ? 700 : 500}>
                    {day}
                  </MainText>
                </View>
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  calendar: {gap: spacing.xs},
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    marginBottom: spacing.xs,
  },
  monthFields: {flex: 1, minWidth: 0, flexDirection: 'row', gap: spacing.xs},
  monthField: {flex: 1, minWidth: 0},
  monthButton: {
    width: control.touch,
    height: control.touch,
    alignItems: 'center',
    justifyContent: 'center',
  },
  disabledMonth: {opacity: 0.4},
  row: {flexDirection: 'row'},
  cell: {
    flex: 1,
    minWidth: 0,
    height: control.touch,
    alignItems: 'center',
    justifyContent: 'center',
  },
  day: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  selected: {backgroundColor: colors.primary},
  pressed: {opacity: 0.7},
});
