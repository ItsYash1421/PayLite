import { DayRange, daysInRange, shortRange } from '../../lib/calendar';
import { PresetSpendPeriod, SpendBucket, Spends } from './types';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export type SpendChoice = { kind: 'preset'; period: PresetSpendPeriod } | { kind: 'custom'; range: DayRange };
export type BucketScale = 'weekdays' | 'dates' | 'weeks' | 'months';

export const LAST_7_DAYS: SpendChoice = { kind: 'preset', period: 'WEEK' };

const PRESETS: { value: PresetSpendPeriod; label: string }[] = [
  { value: 'WEEK', label: '7 days' },
  { value: 'MONTH', label: '30 days' },
  { value: 'YEAR', label: '12 months' },
];

const PERIOD_PHRASE: Record<PresetSpendPeriod, string> = {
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

export function spendOptions(choice: SpendChoice, today: Date = new Date()) {
  const custom = choice.kind === 'custom' ? shortRange(choice.range, today) : 'Custom';
  return [{ value: 'CUSTOM' as const, label: custom, icon: 'calendar' as const }, ...PRESETS];
}

export function choiceKey(choice: SpendChoice): PresetSpendPeriod | 'CUSTOM' {
  return choice.kind === 'custom' ? 'CUSTOM' : choice.period;
}

export function scaleOf(spends: Pick<Spends, 'bucketUnit' | 'buckets'>): BucketScale {
  if (spends.bucketUnit === 'MONTH') {
    return 'months';
  }
  if (spends.bucketUnit === 'WEEK') {
    return 'weeks';
  }
  return spends.buckets.length <= 7 ? 'weekdays' : 'dates';
}

export function comparedWith(spends: Pick<Spends, 'period' | 'from' | 'to'>): string {
  if (spends.period !== 'CUSTOM') {
    return PERIOD_PHRASE[spends.period];
  }
  const days = daysInRange({ from: spends.from, to: spends.to });
  return days === 1 ? 'the day before' : `the ${days} days before`;
}

export function bucketLabel(bucket: SpendBucket, scale: BucketScale): string {
  const { year, month, date } = parseDay(bucket.start);
  if (scale === 'months') {
    return MONTHS[month];
  }
  if (scale === 'weekdays') {
    return WEEKDAYS[new Date(Date.UTC(year, month, date)).getUTCDay()];
  }
  if (scale === 'weeks') {
    return `${date} ${MONTHS[month]}`;
  }
  return String(date);
}

export function showLabel(index: number, count: number, scale: BucketScale): boolean {
  if (scale === 'dates') {
    const stepFromEnd = (count - 1 - index) % 7;
    return stepFromEnd === 0 || (index === 0 && stepFromEnd >= 3);
  }
  if (scale === 'weeks') {
    return (count - 1 - index) % 3 === 0;
  }
  return true;
}

export function bucketTitle(bucket: SpendBucket, scale: BucketScale): string {
  const { year, month, date } = parseDay(bucket.start);
  if (scale === 'months') {
    return `${MONTHS[month]} ${year}`;
  }
  return scale === 'weeks' ? `Week of ${date} ${MONTHS[month]}` : `${date} ${MONTHS[month]}`;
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
