import {
  ALL_TIME,
  keyOf,
  periodOptions,
  pickableDays,
  presetRange,
  rangeOf,
  statementChoiceFor,
  THIS_MONTH,
} from './periods';

describe('history periods', () => {
  const today = new Date(2026, 11, 16, 18, 30);

  it('leaves all time open', () => {
    expect(presetRange('all', today)).toBeUndefined();
    expect(rangeOf(ALL_TIME, today)).toBeUndefined();
  });

  it('covers the current month up to today', () => {
    expect(presetRange('thisMonth', today)).toEqual({ from: '2026-12-01', to: '2026-12-16' });
  });

  it('covers the whole of last month', () => {
    expect(presetRange('lastMonth', today)).toEqual({ from: '2026-11-01', to: '2026-11-30' });
    expect(presetRange('lastMonth', new Date(2027, 0, 5))).toEqual({ from: '2026-12-01', to: '2026-12-31' });
    expect(presetRange('lastMonth', new Date(2028, 2, 10))).toEqual({ from: '2028-02-01', to: '2028-02-29' });
  });

  it('counts three months including this one', () => {
    expect(presetRange('last3Months', today)).toEqual({ from: '2026-10-01', to: '2026-12-16' });
    expect(presetRange('last3Months', new Date(2027, 1, 3))).toEqual({ from: '2026-12-01', to: '2027-02-03' });
  });

  it('starts this year on 1 January', () => {
    expect(presetRange('thisYear', today)).toEqual({ from: '2026-01-01', to: '2026-12-16' });
  });

  it('uses the chosen dates for a custom period', () => {
    const custom = { kind: 'custom' as const, range: { from: '2026-11-20', to: '2026-12-05' } };
    expect(rangeOf(custom, today)).toEqual({ from: '2026-11-20', to: '2026-12-05' });
    expect(keyOf(custom)).toBe('custom');
    expect(keyOf(THIS_MONTH)).toBe('thisMonth');
  });

  it('shows the chosen dates on the custom chip', () => {
    const custom = { kind: 'custom' as const, range: { from: '2026-11-20', to: '2026-12-05' } };
    expect(periodOptions(ALL_TIME, true, today).map(option => option.label)).toEqual([
      'Custom',
      'All time',
      'This month',
      'Last month',
      'Last 3 months',
      'This year',
    ]);
    expect(periodOptions(custom, true, today)[0].label).toBe('20 Nov – 5 Dec');
  });

  it('never offers an open range for a statement', () => {
    expect(periodOptions(THIS_MONTH, false, today).map(option => option.value)).not.toContain('all');
    expect(statementChoiceFor(ALL_TIME)).toEqual(THIS_MONTH);
    const custom = { kind: 'custom' as const, range: { from: '2026-11-20', to: '2026-12-05' } };
    expect(statementChoiceFor(custom)).toBe(custom);
  });

  it('lets people pick from two years back up to today', () => {
    expect(pickableDays(today)).toEqual({ min: '2024-12-16', max: '2026-12-16' });
  });
});
