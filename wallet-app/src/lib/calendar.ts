export type DayRange = { from: string; to: string };
export type DraftRange = { from?: string; to?: string };
export type Month = { year: number; month: number };
export type DayLimits = { min: string; max: string };
export type DayMark = 'single' | 'start' | 'end' | 'inside' | 'none';

export const MAX_RANGE_DAYS = 366;
export const WEEKDAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

const DAY_MS = 24 * 60 * 60 * 1000;

export function isoDay(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

export function parseDay(iso: string): Date {
  const [year, month, day] = iso.split('-').map(Number);
  return new Date(year, month - 1, day);
}

export function shiftDays(iso: string, days: number): string {
  const date = parseDay(iso);
  return isoDay(new Date(date.getFullYear(), date.getMonth(), date.getDate() + days));
}

export function daysInRange(range: DayRange): number {
  const [from, to] = [parseDay(range.from), parseDay(range.to)];
  const utc = (date: Date) => Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
  return Math.round((utc(to) - utc(from)) / DAY_MS) + 1;
}

export function monthOf(iso: string): Month {
  const date = parseDay(iso);
  return { year: date.getFullYear(), month: date.getMonth() };
}

export function shiftMonth(month: Month, by: number): Month {
  const date = new Date(month.year, month.month + by, 1);
  return { year: date.getFullYear(), month: date.getMonth() };
}

export function compareMonths(a: Month, b: Month): number {
  return a.year * 12 + a.month - (b.year * 12 + b.month);
}

export function monthTitle(month: Month): string {
  return new Date(month.year, month.month, 1).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
}

export function monthGrid(month: Month): (string | null)[][] {
  const weeks = 6;
  const lead = new Date(month.year, month.month, 1).getDay();
  const length = new Date(month.year, month.month + 1, 0).getDate();
  const cells: (string | null)[] = [
    ...Array.from({ length: lead }, () => null),
    ...Array.from({ length }, (_, index) => isoDay(new Date(month.year, month.month, index + 1))),
  ];
  while (cells.length < weeks * 7) {
    cells.push(null);
  }
  return Array.from({ length: weeks }, (_, week) => cells.slice(week * 7, week * 7 + 7));
}

export function pickDay(draft: DraftRange, day: string): DraftRange {
  if (!draft.from || draft.to || day < draft.from) {
    return { from: day };
  }
  return { from: draft.from, to: day };
}

export function lastPickable(draft: DraftRange, limits: DayLimits): string {
  if (draft.from && !draft.to) {
    const cap = shiftDays(draft.from, MAX_RANGE_DAYS - 1);
    return cap < limits.max ? cap : limits.max;
  }
  return limits.max;
}

export function isDisabled(day: string, draft: DraftRange, limits: DayLimits): boolean {
  return day < limits.min || day > lastPickable(draft, limits);
}

export function markOf(day: string, draft: DraftRange): DayMark {
  if (!draft.from) {
    return 'none';
  }
  if (!draft.to) {
    return day === draft.from ? 'single' : 'none';
  }
  if (draft.from === draft.to) {
    return day === draft.from ? 'single' : 'none';
  }
  if (day === draft.from) {
    return 'start';
  }
  if (day === draft.to) {
    return 'end';
  }
  return day > draft.from && day < draft.to ? 'inside' : 'none';
}

export function completeRange(draft: DraftRange): DayRange | undefined {
  return draft.from && draft.to ? { from: draft.from, to: draft.to } : undefined;
}

function dayLabel(iso: string, withYear: boolean): string {
  return parseDay(iso).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    ...(withYear ? { year: 'numeric' } : {}),
  });
}

export function describeRange(range: DayRange): string {
  return range.from === range.to
    ? dayLabel(range.from, true)
    : `${dayLabel(range.from, true)} to ${dayLabel(range.to, true)}`;
}

export function shortRange(range: DayRange, today: Date = new Date()): string {
  const year = String(today.getFullYear());
  const withYear = !range.from.startsWith(year) || !range.to.startsWith(year);
  return range.from === range.to
    ? dayLabel(range.from, withYear)
    : `${dayLabel(range.from, withYear)} – ${dayLabel(range.to, withYear)}`;
}

export const PICKABLE_DAYS_BACK = 730;

export function pickableDays(today: Date = new Date()): DayLimits {
  const max = isoDay(today);
  return { min: shiftDays(max, -PICKABLE_DAYS_BACK), max };
}
