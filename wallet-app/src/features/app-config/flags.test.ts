import { flagsOf, targetAvailable } from './flags';

describe('flagsOf', () => {
  it('treats every feature as on until the config arrives', () => {
    expect(flagsOf(undefined).SPENDS).toBe(true);
  });

  it('uses the switches the server sends', () => {
    const flags = flagsOf({ flags: { ...flagsOf(undefined), REWARDS: false }, banners: [] });
    expect(flags.REWARDS).toBe(false);
    expect(flags.SCAN_PAY).toBe(true);
  });
});

describe('targetAvailable', () => {
  const flags = { ...flagsOf(undefined), ADD_MONEY: false };

  it('hides a button whose feature is off', () => {
    expect(targetAvailable('ADD_MONEY', flags)).toBe(false);
  });

  it('keeps buttons that need no feature', () => {
    expect(targetAvailable('HISTORY', flags)).toBe(true);
  });

  it('has nothing to show without a target', () => {
    expect(targetAvailable(undefined, flags)).toBe(false);
  });
});
