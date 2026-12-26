import {
  getLatestWorshipDate,
  isWorshipSessionDate,
} from '../src/utils/worship-date';
import {getDateStringFromDate} from '../src/utils/date';
test('defaults to the most recent service day', () =>
  expect(
    getDateStringFromDate(getLatestWorshipDate(1, new Date(2026, 11, 18))),
  ).toBe('2026-12-14'));
test('rejects mismatched weekday', () =>
  expect(isWorshipSessionDate(new Date(2026, 11, 18), 1)).toBe(false));
