import { DayRange, isoDay, shortRange, shiftDays } from '../../lib/calendar';

export type PresetPeriod = 'all' | 'thisMonth' | 'lastMonth' | 'last3Months' | 'thisYear';
export type PeriodKey = PresetPeriod | 'custom';
export type PeriodChoice = { kind: 'preset'; period: PresetPeriod } | { kind: 'custom'; range: DayRange };

export const HISTORY_START_DAYS = 730;

const PRESETS: { value: PresetPeriod; label: string }[] = [
  { value: 'all', label: 'All time' },
  { value: 'thisMonth', label: 'This month' },
  { value: 'lastMonth', label: 'Last month' },
  { value: 'last3Months', label: 'Last 3 months' },
  { value: 'thisYear', label: 'This year' },
];

export const ALL_TIME: PeriodChoice = { kind: 'preset', period: 'all' };
export const THIS_MONTH: PeriodChoice = { kind: 'preset', period: 'thisMonth' };

export function presetRange(period: PresetPeriod, today: Date = new Date()): DayRange | undefined {
  const year = today.getFullYear();
  const month = today.getMonth();
  switch (period) {
    case 'all':
      return undefined;
    case 'thisMonth':
      return { from: isoDay(new Date(year, month, 1)), to: isoDay(today) };
    case 'lastMonth':
      return { from: isoDay(new Date(year, month - 1, 1)), to: isoDay(new Date(year, month, 0)) };
    case 'last3Months':
      return { from: isoDay(new Date(year, month - 2, 1)), to: isoDay(today) };
    case 'thisYear':
      return { from: isoDay(new Date(year, 0, 1)), to: isoDay(today) };
  }
}

export function rangeOf(choice: PeriodChoice, today: Date = new Date()): DayRange | undefined {
  return choice.kind === 'custom' ? choice.range : presetRange(choice.period, today);
}

export function keyOf(choice: PeriodChoice): PeriodKey {
  return choice.kind === 'custom' ? 'custom' : choice.period;
}

export function periodOptions(choice: PeriodChoice, withAllTime: boolean, today: Date = new Date()) {
  const presets = withAllTime ? PRESETS : PRESETS.filter(preset => preset.value !== 'all');
  const custom = choice.kind === 'custom' ? shortRange(choice.range, today) : 'Custom';
  return [{ value: 'custom' as const, label: custom, icon: 'calendar' as const }, ...presets];
}

export function statementChoiceFor(choice: PeriodChoice): PeriodChoice {
  return choice.kind === 'preset' && choice.period === 'all' ? THIS_MONTH : choice;
}

export function pickableDays(today: Date = new Date()) {
  const max = isoDay(today);
  return { min: shiftDays(max, -HISTORY_START_DAYS), max };
}
