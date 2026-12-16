import { countUpValue, easeOutCubic } from './count-up';

describe('countUpValue', () => {
  it('starts at the origin and ends exactly on the target', () => {
    expect(countUpValue(0, 48200, 0)).toBe(0);
    expect(countUpValue(0, 48200, 1)).toBe(48200);
  });

  it('moves most of the way early, as an ease-out does', () => {
    expect(countUpValue(0, 10000, 0.5)).toBe(8750);
  });

  it('counts down when the balance drops', () => {
    expect(countUpValue(50000, 35100, 1)).toBe(35100);
    expect(countUpValue(50000, 35100, 0.5)).toBeLessThan(50000);
  });

  it('clamps progress outside 0 to 1', () => {
    expect(easeOutCubic(-1)).toBe(0);
    expect(easeOutCubic(2)).toBe(1);
  });

  it('returns whole paise only', () => {
    expect(Number.isInteger(countUpValue(0, 14999, 0.37))).toBe(true);
  });
});
