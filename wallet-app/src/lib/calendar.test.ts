import {
  completeRange,
  daysInRange,
  describeRange,
  isDisabled,
  lastPickable,
  markOf,
  monthGrid,
  monthTitle,
  pickDay,
  pickableDays,
  shiftDays,
  shiftMonth,
  shortRange,
} from './calendar';

const limits = { min: '2024-12-16', max: '2026-12-16' };

describe('calendar', () => {
  it('lays every month out in six Sunday-first weeks so the height never jumps', () => {
    const weeks = monthGrid({ year: 2026, month: 11 });
    expect(weeks[0]).toEqual([null, null, '2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-05']);
    expect(weeks).toHaveLength(6);
    expect(weeks.every(week => week.length === 7)).toBe(true);
    expect(weeks.flat().filter(Boolean)).toHaveLength(31);
    expect(weeks[4]).toEqual(['2026-12-27', '2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31', null, null]);
    expect(monthGrid({ year: 2027, month: 1 })).toHaveLength(6);
    expect(monthGrid({ year: 2026, month: 7 }).flat().filter(Boolean)).toHaveLength(31);
  });

  it('knows leap years', () => {
    expect(monthGrid({ year: 2028, month: 1 }).flat().filter(Boolean)).toHaveLength(29);
    expect(monthGrid({ year: 2026, month: 1 }).flat().filter(Boolean)).toHaveLength(28);
  });

  it('moves between months and years', () => {
    expect(shiftMonth({ year: 2026, month: 0 }, -1)).toEqual({ year: 2025, month: 11 });
    expect(shiftMonth({ year: 2026, month: 11 }, 1)).toEqual({ year: 2027, month: 0 });
    expect(monthTitle({ year: 2026, month: 11 })).toBe('December 2026');
  });

  it('counts days with both ends included', () => {
    expect(daysInRange({ from: '2026-12-16', to: '2026-12-16' })).toBe(1);
    expect(daysInRange({ from: '2026-11-25', to: '2026-12-05' })).toBe(11);
    expect(daysInRange({ from: '2026-03-01', to: '2026-03-31' })).toBe(31);
    expect(shiftDays('2026-12-31', 1)).toBe('2027-01-01');
  });

  it('picks a start, then an end', () => {
    const start = pickDay({}, '2026-12-03');
    expect(start).toEqual({ from: '2026-12-03' });
    expect(pickDay(start, '2026-12-10')).toEqual({ from: '2026-12-03', to: '2026-12-10' });
  });

  it('treats the same day twice as one day', () => {
    expect(pickDay({ from: '2026-12-03' }, '2026-12-03')).toEqual({ from: '2026-12-03', to: '2026-12-03' });
  });

  it('restarts when the end is before the start or a range is already done', () => {
    expect(pickDay({ from: '2026-12-10' }, '2026-12-03')).toEqual({ from: '2026-12-03' });
    expect(pickDay({ from: '2026-12-01', to: '2026-12-05' }, '2026-12-09')).toEqual({ from: '2026-12-09' });
  });

  it('blocks the future and anything before the first day', () => {
    expect(isDisabled('2026-12-17', {}, limits)).toBe(true);
    expect(isDisabled('2026-12-16', {}, limits)).toBe(false);
    expect(isDisabled('2024-12-15', {}, limits)).toBe(true);
  });

  it('keeps an open range within 366 days', () => {
    const draft = { from: '2025-01-01' };
    expect(lastPickable(draft, limits)).toBe('2026-01-01');
    expect(daysInRange({ from: '2025-01-01', to: lastPickable(draft, limits) })).toBe(366);
    expect(isDisabled('2026-01-02', draft, limits)).toBe(true);
    expect(isDisabled('2024-12-20', draft, limits)).toBe(false);
    expect(lastPickable({ from: '2026-12-01' }, limits)).toBe('2026-12-16');
  });

  it('marks the ends and the days between', () => {
    const draft = { from: '2026-12-03', to: '2026-12-06' };
    expect(['2026-12-02', '2026-12-03', '2026-12-04', '2026-12-06', '2026-12-07'].map(day => markOf(day, draft))).toEqual([
      'none',
      'start',
      'inside',
      'end',
      'none',
    ]);
    expect(markOf('2026-12-03', { from: '2026-12-03' })).toBe('single');
    expect(markOf('2026-12-03', { from: '2026-12-03', to: '2026-12-03' })).toBe('single');
  });

  it('only completes a range with both ends', () => {
    expect(completeRange({ from: '2026-12-03' })).toBeUndefined();
    expect(completeRange({ from: '2026-12-03', to: '2026-12-05' })).toEqual({ from: '2026-12-03', to: '2026-12-05' });
  });

  it('describes ranges for people', () => {
    const today = new Date(2026, 11, 16);
    expect(describeRange({ from: '2026-11-01', to: '2026-11-30' })).toBe('1 Nov 2026 to 30 Nov 2026');
    expect(shortRange({ from: '2026-12-03', to: '2026-12-10' }, today)).toBe('3 Dec – 10 Dec');
    expect(shortRange({ from: '2025-12-20', to: '2026-01-05' }, today)).toBe('20 Dec 2025 – 5 Jan 2026');
    expect(shortRange({ from: '2026-12-16', to: '2026-12-16' }, today)).toBe('16 Dec');
  });
});

describe('pickableDays', () => {
  it('lets people pick from two years back up to today', () => {
    expect(pickableDays(new Date(2026, 11, 16))).toEqual({ min: '2024-12-16', max: '2026-12-16' });
  });
});
