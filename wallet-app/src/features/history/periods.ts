export type HistoryPeriod = 'all' | 'thisMonth' | 'lastMonth' | 'last3Months' | 'thisYear';
export type StatementPeriod = Exclude<HistoryPeriod, 'all'>;

export type DayRange = { from: string; to: string };

export const HISTORY_PERIODS: { value: HistoryPeriod; label: string }[] = [
  { value: 'all', label: 'All time' },
  { value: 'thisMonth', label: 'This month' },
  { value: 'lastMonth', label: 'Last month' },
  { value: 'last3Months', label: 'Last 3 months' },
  { value: 'thisYear', label: 'This year' },
];

export const STATEMENT_PERIODS = HISTORY_PERIODS.filter(
  (period): period is { value: StatementPeriod; label: string } => period.value !== 'all',
);

export function isoDay(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

export function rangeOf(period: HistoryPeriod, today: Date = new Date()): DayRange | undefined {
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

export function statementPeriodFor(period: HistoryPeriod): StatementPeriod {
  return period === 'all' ? 'thisMonth' : period;
}

export function describeRange(range: DayRange): string {
  const label = (iso: string) => {
    const [year, month, day] = iso.split('-').map(Number);
    return new Date(year, month - 1, day).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  };
  return range.from === range.to ? label(range.from) : `${label(range.from)} to ${label(range.to)}`;
}
