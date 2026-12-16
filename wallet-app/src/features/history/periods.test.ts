import { describeRange, isoDay, rangeOf, statementPeriodFor, STATEMENT_PERIODS } from './periods';

describe('history periods', () => {
  const today = new Date(2026, 11, 16, 18, 30);

  it('leaves all time open', () => {
    expect(rangeOf('all', today)).toBeUndefined();
  });

  it('covers the current month up to today', () => {
    expect(rangeOf('thisMonth', today)).toEqual({ from: '2026-12-01', to: '2026-12-16' });
  });

  it('covers the whole of last month', () => {
    expect(rangeOf('lastMonth', today)).toEqual({ from: '2026-11-01', to: '2026-11-30' });
    expect(rangeOf('lastMonth', new Date(2027, 0, 5))).toEqual({ from: '2026-12-01', to: '2026-12-31' });
    expect(rangeOf('lastMonth', new Date(2028, 2, 10))).toEqual({ from: '2028-02-01', to: '2028-02-29' });
  });

  it('counts three months including this one', () => {
    expect(rangeOf('last3Months', today)).toEqual({ from: '2026-10-01', to: '2026-12-16' });
    expect(rangeOf('last3Months', new Date(2027, 1, 3))).toEqual({ from: '2026-12-01', to: '2027-02-03' });
  });

  it('starts this year on 1 January', () => {
    expect(rangeOf('thisYear', today)).toEqual({ from: '2026-01-01', to: '2026-12-16' });
  });

  it('never offers an open range for a statement', () => {
    expect(STATEMENT_PERIODS.map(period => period.value)).not.toContain('all');
    expect(statementPeriodFor('all')).toBe('thisMonth');
    expect(statementPeriodFor('lastMonth')).toBe('lastMonth');
  });

  it('pads days and months', () => {
    expect(isoDay(new Date(2026, 0, 5))).toBe('2026-01-05');
  });

  it('describes a range for people', () => {
    expect(describeRange({ from: '2026-11-01', to: '2026-11-30' })).toBe('1 Nov 2026 to 30 Nov 2026');
    expect(describeRange({ from: '2026-12-16', to: '2026-12-16' })).toBe('16 Dec 2026');
  });
});
