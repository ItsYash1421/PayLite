import {
  bucketLabel,
  bucketTitle,
  categoryLabel,
  changeFrom,
  choiceKey,
  comparedWith,
  LAST_7_DAYS,
  scaleOf,
  shareOf,
  showLabel,
  spendOptions,
} from './present';
import { SpendBucket } from './types';

const bucket = (start: string): SpendBucket => ({ start, totalPaise: 0, count: 0 });
const days = (count: number) => Array.from({ length: count }, () => bucket('2026-12-01'));

describe('bucket scales', () => {
  it('uses weekdays for a week or less, dates for longer daily ranges, then weeks and months', () => {
    expect(scaleOf({ bucketUnit: 'DAY', buckets: days(7) })).toBe('weekdays');
    expect(scaleOf({ bucketUnit: 'DAY', buckets: days(30) })).toBe('dates');
    expect(scaleOf({ bucketUnit: 'WEEK', buckets: days(9) })).toBe('weeks');
    expect(scaleOf({ bucketUnit: 'MONTH', buckets: days(12) })).toBe('months');
  });
});

describe('bucket labels', () => {
  it('names weekdays for a week', () => {
    expect(bucketLabel(bucket('2026-12-16'), 'weekdays')).toBe('Wed');
  });

  it('names months for a year and adds the year to the title', () => {
    expect(bucketLabel(bucket('2026-01-01'), 'months')).toBe('Jan');
    expect(bucketTitle(bucket('2026-01-01'), 'months')).toBe('Jan 2026');
  });

  it('shows the date for a month of days', () => {
    expect(bucketLabel(bucket('2026-12-05'), 'dates')).toBe('5');
    expect(bucketTitle(bucket('2026-12-05'), 'dates')).toBe('5 Dec');
  });

  it('names a week by its Monday', () => {
    expect(bucketLabel(bucket('2026-11-30'), 'weeks')).toBe('30 Nov');
    expect(bucketTitle(bucket('2026-11-30'), 'weeks')).toBe('Week of 30 Nov');
  });

  it('labels every seventh day counting back from the last', () => {
    const shown = Array.from({ length: 30 }, (_, index) => showLabel(index, 30, 'dates'));
    expect(shown.filter(Boolean)).toHaveLength(5);
    expect(shown[29]).toBe(true);
    expect(shown[22]).toBe(true);
  });

  it('labels the first day only when it is not crowded by the next label', () => {
    const labelled = (count: number) =>
      Array.from({ length: count }, (_, index) => index).filter(index => showLabel(index, count, 'dates'));
    expect(labelled(16)).toEqual([1, 8, 15]);
    expect(labelled(12)).toEqual([0, 4, 11]);
  });

  it('labels every third week counting back from the last', () => {
    const shown = Array.from({ length: 10 }, (_, index) => showLabel(index, 10, 'weeks'));
    expect(shown).toEqual([true, false, false, true, false, false, true, false, false, true]);
  });
});

describe('choices', () => {
  const today = new Date(2026, 11, 16);

  it('puts Custom first and shows the picked dates on it', () => {
    expect(spendOptions(LAST_7_DAYS, today).map(option => option.label)).toEqual([
      'Custom',
      '7 days',
      '30 days',
      '12 months',
    ]);
    const custom = { kind: 'custom' as const, range: { from: '2026-12-03', to: '2026-12-10' } };
    expect(spendOptions(custom, today)[0].label).toBe('3 Dec – 10 Dec');
    expect(choiceKey(custom)).toBe('CUSTOM');
    expect(choiceKey(LAST_7_DAYS)).toBe('WEEK');
  });

  it('compares a custom range with the same number of days before it', () => {
    expect(comparedWith({ period: 'CUSTOM', from: '2026-12-03', to: '2026-12-10' })).toBe('the 8 days before');
    expect(comparedWith({ period: 'CUSTOM', from: '2026-12-03', to: '2026-12-03' })).toBe('the day before');
    expect(comparedWith({ period: 'WEEK', from: '2026-12-10', to: '2026-12-16' })).toBe('the 7 days before');
  });
});

describe('changeFrom', () => {
  it('reports a rise', () => {
    expect(changeFrom(10_000, 12_500)).toEqual({ direction: 'up', percent: 25 });
  });

  it('reports a fall', () => {
    expect(changeFrom(10_000, 5_000)).toEqual({ direction: 'down', percent: 50 });
  });

  it('has nothing to compare against when the earlier period was empty', () => {
    expect(changeFrom(0, 5_000).direction).toBe('new');
    expect(changeFrom(0, 0).direction).toBe('same');
  });
});

describe('shares and categories', () => {
  it('rounds a share of the total', () => {
    expect(shareOf(1, 3)).toBe(33);
    expect(shareOf(5, 0)).toBe(0);
  });

  it('names known categories and falls back to Other', () => {
    expect(categoryLabel('FOOD_AND_BEVERAGES')).toBe('Food & drinks');
    expect(categoryLabel('SPACE')).toBe('Other');
  });
});
