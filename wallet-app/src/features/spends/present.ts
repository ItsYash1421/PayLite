import { SpendBucket, SpendPeriod } from './types';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export const PERIOD_OPTIONS: { value: SpendPeriod; label: string }[] = [
  { value: 'WEEK', label: '7 days' },
  { value: 'MONTH', label: '30 days' },
  { value: 'YEAR', label: '12 months' },
];

export const PERIOD_PHRASE: Record<SpendPeriod, string> = {
  WEEK: 'the 7 days before',
  MONTH: 'the 30 days before',
  YEAR: 'the year before',
};

const CATEGORY_LABELS: Record<string, string> = {
  FOOD_AND_BEVERAGES: 'Food & drinks',
  RETAIL: 'Shopping',
  SERVICES: 'Services',
  EDUCATION: 'Education',
  HEALTHCARE: 'Health',
  TRAVEL: 'Travel',
  OTHER: 'Other',
};

function parseDay(day: string): { year: number; month: number; date: number } {
  const [year, month, date] = day.split('-').map(Number);
  return { year, month: month - 1, date };
}

export function bucketLabel(bucket: SpendBucket, period: SpendPeriod): string {
  const { year, month, date } = parseDay(bucket.start);
  if (period === 'YEAR') {
    return MONTHS[month];
  }
  if (period === 'WEEK') {
    return WEEKDAYS[new Date(Date.UTC(year, month, date)).getUTCDay()];
  }
  return String(date);
}

export function showLabel(index: number, count: number, period: SpendPeriod): boolean {
  if (period === 'MONTH') {
    return index === 0 || index === count - 1 || (count - 1 - index) % 7 === 0;
  }
  return true;
}

export function bucketTitle(bucket: SpendBucket, period: SpendPeriod): string {
  const { month, date } = parseDay(bucket.start);
  return period === 'YEAR' ? MONTHS[month] : `${date} ${MONTHS[month]}`;
}

export function categoryLabel(category: string): string {
  return CATEGORY_LABELS[category] ?? 'Other';
}

export type Change = { direction: 'up' | 'down' | 'same' | 'new'; percent: number };

export function changeFrom(previous: number, current: number): Change {
  if (previous === 0) {
    return { direction: current === 0 ? 'same' : 'new', percent: 0 };
  }
  const percent = Math.round((Math.abs(current - previous) / previous) * 100);
  if (percent === 0) {
    return { direction: 'same', percent: 0 };
  }
  return { direction: current > previous ? 'up' : 'down', percent };
}

export function shareOf(part: number, total: number): number {
  return total <= 0 ? 0 : Math.round((part / total) * 100);
}
