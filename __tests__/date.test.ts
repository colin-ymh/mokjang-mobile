import {
  getDateFromString,
  getDateStringFromDate,
  getTimeStringFromDate,
} from '../src/utils/date';

test('preserves a calendar day in the device timezone', () => {
  const date = getDateFromString('2026-12-14');
  expect(getDateStringFromDate(date)).toBe('2026-12-14');
  expect(date?.getDay()).toBe(1);
});
test('keeps the full timestamp instant', () => {
  expect(getDateFromString('2026-12-13T15:00:00Z')?.toISOString()).toBe(
    '2026-12-13T15:00:00.000Z',
  );
});
test('rejects invalid calendar dates', () => {
  expect(getDateFromString('2026-02-30')).toBeNull();
  expect(getDateFromString('invalid')).toBeNull();
});
test('formats local hours and minutes', () => {
  expect(getTimeStringFromDate(new Date(2026, 11, 14, 9, 5))).toBe('09:05');
});
