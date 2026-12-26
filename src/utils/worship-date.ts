// Same weekday rule as the web attendance entry.
export const getLatestWorshipDate = (day: number, now = new Date()) => {
  const date = new Date(now);
  date.setHours(0, 0, 0, 0);
  if (Number.isInteger(day) && day >= 0 && day <= 6)
    date.setDate(date.getDate() - ((date.getDay() - day + 7) % 7));
  return date;
};
export const isWorshipSessionDate = (date: Date, day: number) =>
  Number.isInteger(day) &&
  day >= 0 &&
  day <= 6 &&
  !Number.isNaN(date.getTime()) &&
  date.getDay() === day;
