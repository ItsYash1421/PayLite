import { bucketLabel, bucketTitle, categoryLabel, changeFrom, shareOf, showLabel } from './present';

describe('bucket labels', () => {
  it('names weekdays for a week', () => {
    expect(bucketLabel({ start: '2026-12-16', totalPaise: 0, count: 0 }, 'WEEK')).toBe('Wed');
  });

  it('names months for a year', () => {
    expect(bucketLabel({ start: '2026-01-01', totalPaise: 0, count: 0 }, 'YEAR')).toBe('Jan');
  });

  it('shows the date for a month', () => {
    expect(bucketLabel({ start: '2026-12-05', totalPaise: 0, count: 0 }, 'MONTH')).toBe('5');
    expect(bucketTitle({ start: '2026-12-05', totalPaise: 0, count: 0 }, 'MONTH')).toBe('5 Dec');
  });

  it('labels every seventh day of a month counting back from today', () => {
    const shown = Array.from({ length: 30 }, (_, index) => showLabel(index, 30, 'MONTH'));
    expect(shown.filter(Boolean)).toHaveLength(6);
    expect(shown[29]).toBe(true);
    expect(shown[22]).toBe(true);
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
